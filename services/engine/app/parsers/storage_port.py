"""Upload storage port. Tests fake this; R2 uses the public storage helpers."""

from __future__ import annotations

from typing import Protocol

from pydantic import BaseModel, ConfigDict

from app.core.config import StorageSettings
from app.core.storage import (
    S3ClientProtocol,
    assert_safe_segment,
    create_s3_client,
    validate_resume_upload,
)
from app.parsers.errors import ResumeParseError


class StoredUpload(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")
    key: str
    sha256: str
    size_bytes: int
    content_type: str


class ResumeUploadStore(Protocol):
    def put_upload(
        self, user_id: str, upload_id: str, data: bytes, content_type: str
    ) -> StoredUpload: ...


def build_upload_key(user_id: str, upload_id: str) -> str:
    """Return `users/{user_id}/uploads/{upload_id}`."""
    safe_user = assert_safe_segment(user_id, "user_id")
    safe_upload = assert_safe_segment(upload_id, "upload_id")
    return f"users/{safe_user}/uploads/{safe_upload}"


class MemoryUploadStore:
    """In-process stand-in used when JA_RESUME_STORAGE=memory."""

    def __init__(self) -> None:
        self.objects: dict[str, bytes] = {}

    def put_upload(
        self, user_id: str, upload_id: str, data: bytes, content_type: str
    ) -> StoredUpload:
        return _store_validated(self.objects, user_id, upload_id, data, content_type)


class R2UploadStore:
    """Put validated bytes with the public R2/MinIO client. Tests pass a fake client."""

    def __init__(
        self, settings: StorageSettings | None = None, *, client: S3ClientProtocol | None = None
    ) -> None:
        self._settings = settings or StorageSettings()
        self._client = client if client is not None else create_s3_client(self._settings)

    def put_upload(
        self, user_id: str, upload_id: str, data: bytes, content_type: str
    ) -> StoredUpload:
        stored = _validated_upload(user_id, upload_id, data, content_type)
        self._client.put_object(
            Bucket=self._settings.r2_bucket_name,
            Key=stored.key,
            Body=data,
            ContentType=stored.content_type,
            ContentLength=stored.size_bytes,
            ServerSideEncryption=self._settings.server_side_encryption,
            Metadata={"sha256": stored.sha256, "user_id": user_id},
        )
        return stored


def _store_validated(
    objects: dict[str, bytes], user_id: str, upload_id: str, data: bytes, content_type: str
) -> StoredUpload:
    stored = _validated_upload(user_id, upload_id, data, content_type)
    objects[stored.key] = data
    return stored


def _validated_upload(user_id: str, upload_id: str, data: bytes, content_type: str) -> StoredUpload:
    validated = validate_resume_upload(data)
    if content_type != validated.content_type:
        raise ResumeParseError(
            "mime_mismatch", "Declared MIME does not match the file signature.", 400
        )
    return StoredUpload(
        key=build_upload_key(user_id, upload_id),
        sha256=validated.sha256,
        size_bytes=validated.size_bytes,
        content_type=validated.content_type,
    )
