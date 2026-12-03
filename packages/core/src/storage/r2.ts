import { createHash } from 'node:crypto';
import {
  CreateBucketCommand, DeleteObjectsCommand, GetObjectCommand, HeadBucketCommand,
  ListObjectsV2Command, PutObjectCommand, S3Client,
  type DeleteObjectsCommandOutput, type ListObjectsV2CommandOutput,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export const MAX_RESUME_UPLOAD_BYTES = 10 * 1024 * 1024;
export const DEFAULT_SIGNED_URL_TTL_SECONDS = 300;
export const MAX_SIGNED_URL_TTL_SECONDS = 300;
const DELETE_BATCH_SIZE = 1000;

export type DocumentFileExt = 'pdf' | 'docx';
export type SupportedS3Command =
  | PutObjectCommand | GetObjectCommand | ListObjectsV2Command
  | DeleteObjectsCommand | HeadBucketCommand | CreateBucketCommand;

export interface S3CommandExecutor { send(command: SupportedS3Command): Promise<unknown>; }
export type PresignGetObjectFn = (bucket: string, key: string, expiresInSeconds: number) => Promise<string>;
export interface StorageDeps { readonly executor?: S3CommandExecutor; readonly presign?: PresignGetObjectFn; }

export interface R2StorageConfig {
  readonly endpoint?: string | undefined;
  readonly accountId?: string | undefined;
  readonly bucket: string;
  readonly accessKeyId: string;
  readonly secretAccessKey: string;
  readonly region?: string | undefined;
  readonly forcePathStyle?: boolean | undefined;
  readonly defaultPresignTtlSeconds?: number | undefined;
  readonly serverSideEncryption?: 'AES256' | 'aws:kms' | undefined;
}
export interface ValidatedUpload {
  readonly ext: DocumentFileExt;
  readonly contentType: string;
  readonly sizeBytes: number;
  readonly sha256: string;
}
export interface UploadResumeInput {
  readonly userId: string;
  readonly docId: string;
  readonly bytes: Uint8Array;
  readonly expectedExt?: DocumentFileExt | undefined;
}
export interface UploadedResumeReceipt extends ValidatedUpload {
  readonly key: string;
  readonly bucket: string;
  readonly serverSideEncryption: 'AES256' | 'aws:kms';
}
export interface DeleteUserPrefixResult {
  readonly prefix: string;
  readonly deletedCount: number;
  readonly deletedKeys: readonly string[];
}
export class StorageValidationError extends Error {
  constructor(message: string) { super(message); this.name = 'StorageValidationError'; }
}
export class StorageOperationError extends Error {
  constructor(message: string) { super(message); this.name = 'StorageOperationError'; }
}

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d] as const;
const DOCX_ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04] as const;
const SAFE_SEGMENT_RE = /^[A-Za-z0-9_-]{1,128}$/;
const CONTENT_TYPES: Readonly<Record<DocumentFileExt, string>> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

function hasMagicPrefix(bytes: Uint8Array, signature: readonly number[]): boolean {
  return bytes.byteLength >= signature.length && signature.every((b, idx) => bytes[idx] === b);
}

export function detectDocumentFormat(bytes: Uint8Array): DocumentFileExt | null {
  if (hasMagicPrefix(bytes, PDF_MAGIC)) return 'pdf';
  if (hasMagicPrefix(bytes, DOCX_ZIP_MAGIC)) return 'docx';
  return null;
}

export function assertSafeStorageSegment(segment: string, label: string): string {
  if (!SAFE_SEGMENT_RE.test(segment)) throw new StorageValidationError(`Invalid ${label} identifier.`);
  return segment;
}

export function buildUserPrefix(userId: string): string {
  return `users/${assertSafeStorageSegment(userId, 'user_id')}/`;
}

export function buildResumeStorageKey(userId: string, docId: string, ext: DocumentFileExt): string {
  const safeUser = assertSafeStorageSegment(userId, 'user_id');
  const safeDoc = assertSafeStorageSegment(docId, 'doc_id');
  return `users/${safeUser}/resumes/${safeDoc}.${ext}`;
}

export function validateResumeUploadBytes(bytes: Uint8Array, expectedExt?: DocumentFileExt): ValidatedUpload {
  if (bytes.byteLength === 0) throw new StorageValidationError('Resume upload cannot be empty.');
  if (bytes.byteLength > MAX_RESUME_UPLOAD_BYTES) {
    throw new StorageValidationError(`Resume upload exceeds ${MAX_RESUME_UPLOAD_BYTES} bytes limit.`);
  }
  const detected = detectDocumentFormat(bytes);
  if (!detected) throw new StorageValidationError('Unsupported file signature; expected PDF or DOCX.');
  if (expectedExt && detected !== expectedExt) {
    throw new StorageValidationError(`Declared .${expectedExt} mismatches .${detected} signature.`);
  }
  return {
    ext: detected,
    contentType: CONTENT_TYPES[detected],
    sizeBytes: bytes.byteLength,
    sha256: createHash('sha256').update(bytes).digest('hex'),
  };
}

function resolveEndpoint(
  endpoint: string | undefined,
  accountId: string | undefined,
): { readonly endpoint?: string; readonly forcePathStyle: boolean } {
  if (endpoint && endpoint.length > 0) return { endpoint, forcePathStyle: true };
  if (accountId && accountId.length > 0) {
    return { endpoint: `https://${accountId}.r2.cloudflarestorage.com`, forcePathStyle: false };
  }
  return { forcePathStyle: true };
}

export function loadR2ConfigFromEnv(
  env: Readonly<Record<string, string | undefined>> = process.env,
): R2StorageConfig {
  const rawTtl = Number.parseInt(env['R2_SIGNED_URL_TTL_SECONDS'] ?? '300', 10);
  const resolved = resolveEndpoint(env['S3_ENDPOINT_URL'], env['R2_ACCOUNT_ID']);
  return {
    ...(resolved.endpoint !== undefined ? { endpoint: resolved.endpoint } : {}),
    ...(env['R2_ACCOUNT_ID'] !== undefined ? { accountId: env['R2_ACCOUNT_ID'] } : {}),
    bucket: env['R2_BUCKET_NAME'] ?? 'jobsautopilot-artifacts',
    accessKeyId: env['R2_ACCESS_KEY_ID'] ?? 'ja_minio_dev',
    secretAccessKey: env['R2_SECRET_ACCESS_KEY'] ?? 'ja_minio_dev_secret_123',
    region: env['S3_ENDPOINT_URL'] ? 'us-east-1' : 'auto',
    forcePathStyle: resolved.forcePathStyle,
    defaultPresignTtlSeconds: Number.isFinite(rawTtl) ? rawTtl : DEFAULT_SIGNED_URL_TTL_SECONDS,
    serverSideEncryption: 'AES256',
  };
}

export function createS3Client(config: R2StorageConfig): S3Client {
  const resolved = resolveEndpoint(config.endpoint, config.accountId);
  return new S3Client({
    region: config.region ?? 'auto',
    ...(resolved.endpoint !== undefined ? { endpoint: resolved.endpoint } : {}),
    forcePathStyle: config.forcePathStyle ?? resolved.forcePathStyle,
    credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });
}

function sendS3Command(s3: S3Client, command: SupportedS3Command): Promise<unknown> {
  if (command instanceof PutObjectCommand) return s3.send(command);
  if (command instanceof GetObjectCommand) return s3.send(command);
  if (command instanceof ListObjectsV2Command) return s3.send(command);
  if (command instanceof DeleteObjectsCommand) return s3.send(command);
  if (command instanceof HeadBucketCommand) return s3.send(command);
  return s3.send(command);
}

function assertBoundedTtl(expiresInSeconds: number): number {
  if (!Number.isInteger(expiresInSeconds) || expiresInSeconds < 1 || expiresInSeconds > MAX_SIGNED_URL_TTL_SECONDS) {
    throw new StorageValidationError(`Signed URL TTL must be 1..${MAX_SIGNED_URL_TTL_SECONDS}s.`);
  }
  return expiresInSeconds;
}

export class R2StorageService {
  private readonly config: R2StorageConfig;
  private readonly executor: S3CommandExecutor;
  private readonly presign: PresignGetObjectFn;

  constructor(config: R2StorageConfig, deps?: StorageDeps) {
    this.config = config;
    const s3 = deps?.executor && deps?.presign ? null : createS3Client(config);
    this.executor = deps?.executor ?? {
      send: (cmd: SupportedS3Command): Promise<unknown> => {
        if (!s3) throw new StorageOperationError('S3 client uninitialized.');
        return sendS3Command(s3, cmd);
      },
    };
    this.presign =
      deps?.presign ??
      ((bucket: string, key: string, expiresIn: number): Promise<string> => {
        if (!s3) throw new StorageOperationError('S3 client uninitialized.');
        return getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn });
      });
  }

  async ensureBucket(): Promise<void> {
    try {
      await this.executor.send(new HeadBucketCommand({ Bucket: this.config.bucket }));
    } catch {
      await this.executor.send(new CreateBucketCommand({ Bucket: this.config.bucket }));
    }
  }

  async uploadResume(input: UploadResumeInput): Promise<UploadedResumeReceipt> {
    const validated = validateResumeUploadBytes(input.bytes, input.expectedExt);
    const key = buildResumeStorageKey(input.userId, input.docId, validated.ext);
    const sse = this.config.serverSideEncryption ?? 'AES256';
    await this.executor.send(new PutObjectCommand({
      Bucket: this.config.bucket,
      Key: key,
      Body: input.bytes,
      ContentType: validated.contentType,
      ContentLength: validated.sizeBytes,
      ServerSideEncryption: sse,
      Metadata: { sha256: validated.sha256, user_id: input.userId, doc_id: input.docId },
    }));
    return { key, bucket: this.config.bucket, ...validated, serverSideEncryption: sse };
  }

  async getSignedDownloadUrl(key: string, userId: string, expiresInSeconds?: number): Promise<string> {
    if (!key.startsWith(buildUserPrefix(userId))) {
      throw new StorageValidationError('Storage key does not belong to the requested tenant.');
    }
    const ttl = assertBoundedTtl(
      expiresInSeconds ?? this.config.defaultPresignTtlSeconds ?? DEFAULT_SIGNED_URL_TTL_SECONDS,
    );
    return this.presign(this.config.bucket, key, ttl);
  }

  async getSignedResumeDownloadUrl(
    userId: string,
    docId: string,
    ext: DocumentFileExt,
    expiresInSeconds?: number,
  ): Promise<string> {
    return this.getSignedDownloadUrl(buildResumeStorageKey(userId, docId, ext), userId, expiresInSeconds);
  }

  async deleteUserPrefix(userId: string): Promise<DeleteUserPrefixResult> {
    const prefix = buildUserPrefix(userId);
    const deletedKeys: string[] = [];
    let continuationToken: string | undefined;
    do {
      const listed = (await this.executor.send(new ListObjectsV2Command({
        Bucket: this.config.bucket,
        Prefix: prefix,
        ...(continuationToken !== undefined ? { ContinuationToken: continuationToken } : {}),
      }))) as ListObjectsV2CommandOutput;
      const batch = (listed.Contents ?? [])
        .map((item) => item.Key)
        .filter((k): k is string => typeof k === 'string' && k.startsWith(prefix));
      await this.deleteBatch(batch, deletedKeys);
      continuationToken = listed.IsTruncated ? listed.NextContinuationToken : undefined;
    } while (continuationToken !== undefined);
    return { prefix, deletedCount: deletedKeys.length, deletedKeys };
  }

  private async deleteBatch(keys: readonly string[], deletedKeys: string[]): Promise<void> {
    for (let i = 0; i < keys.length; i += DELETE_BATCH_SIZE) {
      const slice = keys.slice(i, i + DELETE_BATCH_SIZE);
      if (slice.length === 0) continue;
      const resp = (await this.executor.send(new DeleteObjectsCommand({
        Bucket: this.config.bucket,
        Delete: { Objects: slice.map((Key) => ({ Key })), Quiet: true },
      }))) as DeleteObjectsCommandOutput;
      if (resp.Errors && resp.Errors.length > 0) {
        const firstErr = resp.Errors[0];
        throw new StorageOperationError(`Delete failed (${firstErr?.Key ?? 'unknown'}): ${firstErr?.Message ?? 'error'}`);
      }
      deletedKeys.push(...slice);
    }
  }
}

export function createR2StorageService(
  config: R2StorageConfig = loadR2ConfigFromEnv(),
  deps?: StorageDeps,
): R2StorageService {
  return new R2StorageService(config, deps);
}
