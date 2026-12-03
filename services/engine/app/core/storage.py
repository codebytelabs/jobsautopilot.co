"""Cloudflare R2 / MinIO S3-compatible signed object storage with magic-byte guards."""

from __future__ import annotations

import hashlib
import re
from typing import Literal, Protocol, cast

import boto3  # type: ignore[import-untyped]
from botocore.config import Config  # type: ignore[import-untyped]
from pydantic import BaseModel, ConfigDict

from app.core.config import MAX_RESUME_UPLOAD_BYTES, MAX_SIGNED_URL_TTL_SECONDS, StorageSettings

DocumentFileExt = Literal["pdf", "docx"]

_PDF_MAGIC = b"%PDF-"
_DOCX_MAGIC = b"PK\x03\x04"
_SAFE_SEGMENT_RE = re.compile(r"^[A-Za-z0-9_-]{1,128}$")
_DELETE_BATCH_SIZE = 1000
_CONTENT_TYPES: dict[DocumentFileExt, str] = {
    "pdf": "application/pdf",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}


class StorageValidationError(ValueError):
    """Raised when storage identifiers, file magic bytes, size, or TTL violate policy."""


class StorageOperationError(RuntimeError):
    """Raised when an upstream S3/R2 operation reports partial or full failure."""


class S3ClientProtocol(Protocol):
    """Minimal S3 client surface needed for uploads, signed URLs, and prefix deletion."""

    def put_object(self, **kwargs: object) -> object: ...
    def generate_presigned_url(
        self, ClientMethod: str, Params: dict[str, str], ExpiresIn: int
    ) -> str: ...
    def list_objects_v2(self, **kwargs: object) -> dict[str, object]: ...
    def delete_objects(self, **kwargs: object) -> dict[str, object]: ...
    def head_bucket(self, **kwargs: object) -> object: ...
    def create_bucket(self, **kwargs: object) -> object: ...


class ValidatedUploadPayload(BaseModel):
    """Validated file metadata derived strictly from inspected bytes."""

    model_config = ConfigDict(strict=True, extra="forbid")
    ext: DocumentFileExt
    content_type: str
    size_bytes: int
    sha256: str


class StoredObjectReceipt(BaseModel):
    """Receipt returned after encrypted upload to R2/MinIO."""

    model_config = ConfigDict(strict=True, extra="forbid")
    key: str
    bucket: str
    ext: DocumentFileExt
    content_type: str
    size_bytes: int
    sha256: str
    server_side_encryption: str


class DeletePrefixResult(BaseModel):
    """Summary of recursive GDPR/PDPA/DPDP prefix deletion."""

    model_config = ConfigDict(strict=True, extra="forbid")
    prefix: str
    deleted_count: int
    deleted_keys: list[str]


def assert_safe_segment(value: str, label: str) -> str:
    """Validate identifier segment against path traversal or separator characters."""
    if not _SAFE_SEGMENT_RE.match(value):
        raise StorageValidationError(f"Invalid {label} storage identifier.")
    return value


def build_user_prefix(user_id: str) -> str:
    """Return canonical tenant isolation prefix `users/{user_id}/`."""
    return f"users/{assert_safe_segment(user_id, 'user_id')}/"


def build_resume_storage_key(user_id: str, doc_id: str, ext: DocumentFileExt) -> str:
    """Return deterministic key `users/{user_id}/resumes/{doc_id}.{pdf|docx}`."""
    safe_user = assert_safe_segment(user_id, "user_id")
    safe_doc = assert_safe_segment(doc_id, "doc_id")
    return f"users/{safe_user}/resumes/{safe_doc}.{ext}"


def detect_document_format(data: bytes) -> DocumentFileExt | None:
    """Inspect magic header bytes for PDF (`%PDF-`) or DOCX (`PK\\x03\\x04`)."""
    if data.startswith(_PDF_MAGIC):
        return "pdf"
    if data.startswith(_DOCX_MAGIC):
        return "docx"
    return None


def validate_resume_upload(
    data: bytes,
    expected_ext: DocumentFileExt | None = None,
    *,
    max_bytes: int = MAX_RESUME_UPLOAD_BYTES,
) -> ValidatedUploadPayload:
    """Validate upload byte size and magic-byte signature before S3 PutObject."""
    if not data:
        raise StorageValidationError("Resume upload cannot be empty.")
    if len(data) > max_bytes:
        raise StorageValidationError(f"Resume upload exceeds {max_bytes} bytes limit.")
    detected = detect_document_format(data)
    if detected is None:
        raise StorageValidationError("Unsupported resume signature; expected PDF or DOCX.")
    if expected_ext is not None and detected != expected_ext:
        raise StorageValidationError(
            f"Declared .{expected_ext} mismatches .{detected} signature."
        )
    return ValidatedUploadPayload(
        ext=detected,
        content_type=_CONTENT_TYPES[detected],
        size_bytes=len(data),
        sha256=hashlib.sha256(data).hexdigest(),
    )


def create_s3_client(settings: StorageSettings) -> S3ClientProtocol:
    """Construct a boto3 SigV4 S3 client configured for Cloudflare R2 or MinIO."""
    boto_cfg = Config(signature_version="s3v4", s3={"addressing_style": settings.addressing_style})
    client = boto3.client(
        "s3",
        endpoint_url=settings.resolved_endpoint_url,
        aws_access_key_id=settings.r2_access_key_id,
        aws_secret_access_key=settings.r2_secret_access_key,
        region_name=settings.region_name,
        config=boto_cfg,
    )
    return cast(S3ClientProtocol, client)


class R2StorageService:
    """Tenant-isolated Cloudflare R2 / MinIO object storage wrapper."""

    def __init__(
        self, settings: StorageSettings, *, client: S3ClientProtocol | None = None
    ) -> None:
        self._settings = settings
        self._client = client if client is not None else create_s3_client(settings)

    def ensure_bucket(self) -> None:
        """Ensure target bucket exists (useful in local MinIO bootstrap)."""
        try:
            self._client.head_bucket(Bucket=self._settings.r2_bucket_name)
        except Exception:
            self._client.create_bucket(Bucket=self._settings.r2_bucket_name)

    def upload_resume(
        self,
        user_id: str,
        doc_id: str,
        data: bytes,
        expected_ext: DocumentFileExt | None = None,
    ) -> StoredObjectReceipt:
        """Validate bytes and upload encrypted resume object under tenant key."""
        validated = validate_resume_upload(
            data, expected_ext, max_bytes=self._settings.max_upload_bytes
        )
        key = build_resume_storage_key(user_id, doc_id, validated.ext)
        sse = self._settings.server_side_encryption
        self._client.put_object(
            Bucket=self._settings.r2_bucket_name,
            Key=key,
            Body=data,
            ContentType=validated.content_type,
            ContentLength=validated.size_bytes,
            ServerSideEncryption=sse,
            Metadata={"sha256": validated.sha256, "user_id": user_id, "doc_id": doc_id},
        )
        return StoredObjectReceipt(
            key=key,
            bucket=self._settings.r2_bucket_name,
            ext=validated.ext,
            content_type=validated.content_type,
            size_bytes=validated.size_bytes,
            sha256=validated.sha256,
            server_side_encryption=sse,
        )

    def create_presigned_download_url(
        self, key: str, *, user_id: str, expires_in_seconds: int | None = None
    ) -> str:
        """Generate a bounded 5-minute (<=300s) pre-signed GET URL for tenant key."""
        if not key.startswith(build_user_prefix(user_id)):
            raise StorageValidationError("Storage key does not belong to the requested tenant.")
        ttl = (
            self._settings.signed_url_ttl_seconds
            if expires_in_seconds is None
            else expires_in_seconds
        )
        if ttl < 1 or ttl > MAX_SIGNED_URL_TTL_SECONDS:
            raise StorageValidationError(
                f"Signed URL TTL must be 1..{MAX_SIGNED_URL_TTL_SECONDS}s."
            )
        return self._client.generate_presigned_url(
            "get_object",
            Params={"Bucket": self._settings.r2_bucket_name, "Key": key},
            ExpiresIn=ttl,
        )

    def create_resume_download_url(
        self,
        user_id: str,
        doc_id: str,
        ext: DocumentFileExt,
        *,
        expires_in_seconds: int | None = None,
    ) -> str:
        """Generate a bounded pre-signed GET URL for a deterministic resume key."""
        key = build_resume_storage_key(user_id, doc_id, ext)
        return self.create_presigned_download_url(
            key, user_id=user_id, expires_in_seconds=expires_in_seconds
        )

    def delete_user_prefix(self, user_id: str) -> DeletePrefixResult:
        """Recursively delete all objects under `users/{user_id}/` for compliance purge."""
        prefix = build_user_prefix(user_id)
        deleted_keys: list[str] = []
        token: str | None = None
        while True:
            params: dict[str, object] = {"Bucket": self._settings.r2_bucket_name, "Prefix": prefix}
            if token is not None:
                params["ContinuationToken"] = token
            resp = self._client.list_objects_v2(**params)
            contents = cast(list[dict[str, object]], resp.get("Contents") or [])
            batch = [
                str(item["Key"])
                for item in contents
                if isinstance(item.get("Key"), str) and str(item["Key"]).startswith(prefix)
            ]
            self._delete_batch(batch, deleted_keys)
            next_token = resp.get("NextContinuationToken")
            if not resp.get("IsTruncated") or not isinstance(next_token, str):
                break
            token = next_token
        return DeletePrefixResult(
            prefix=prefix, deleted_count=len(deleted_keys), deleted_keys=deleted_keys
        )

    def _delete_batch(self, keys: list[str], deleted_keys: list[str]) -> None:
        for idx in range(0, len(keys), _DELETE_BATCH_SIZE):
            chunk = keys[idx : idx + _DELETE_BATCH_SIZE]
            if not chunk:
                continue
            resp = self._client.delete_objects(
                Bucket=self._settings.r2_bucket_name,
                Delete={"Objects": [{"Key": key} for key in chunk], "Quiet": True},
            )
            errors = cast(list[dict[str, object]], resp.get("Errors") or [])
            if errors:
                first = errors[0]
                raise StorageOperationError(
                    f"Delete failed ({first.get('Key', 'unknown')}): {first.get('Message', 'err')}"
                )
            deleted_keys.extend(chunk)
