import { describe, expect, it } from 'vitest';
import {
  CreateBucketCommand,
  DeleteObjectsCommand,
  HeadBucketCommand,
  ListObjectsV2Command,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import {
  MAX_RESUME_UPLOAD_BYTES,
  STORAGE_PRESIGN_TTL_SECONDS,
  StorageOperationError,
  StorageValidationError,
  buildResumeStorageKey,
  buildUserPrefix,
  createR2StorageService,
  loadR2ConfigFromEnv,
  validateResumeUploadBytes,
  type S3CommandExecutor,
  type SupportedS3Command,
} from '../src/storage/index';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_USER_ID = '22222222-2222-4222-8222-222222222222';
const DOC_ID = '33333333-3333-4333-8333-333333333333';
const PDF_BYTES = new TextEncoder().encode('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n');
const DOCX_BYTES = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00]);

describe('Cloudflare R2 / MinIO S3 Storage', () => {
  it('derives deterministic tenant-prefixed keys and blocks traversal', () => {
    expect(buildUserPrefix(USER_ID)).toBe(`users/${USER_ID}/`);
    expect(buildResumeStorageKey(USER_ID, DOC_ID, 'pdf')).toBe(
      `users/${USER_ID}/resumes/${DOC_ID}.pdf`,
    );
    expect(buildResumeStorageKey(USER_ID, DOC_ID, 'docx')).toBe(
      `users/${USER_ID}/resumes/${DOC_ID}.docx`,
    );
    expect(() => buildResumeStorageKey('../evil', DOC_ID, 'pdf')).toThrow(StorageValidationError);
    expect(() => buildResumeStorageKey(USER_ID, 'a/b', 'pdf')).toThrow(StorageValidationError);
  });

  it('validates PDF/DOCX magic bytes and enforces 10MB limit', () => {
    const pdf = validateResumeUploadBytes(PDF_BYTES, 'pdf');
    expect(pdf.ext).toBe('pdf');
    expect(pdf.contentType).toBe('application/pdf');
    expect(pdf.sha256).toHaveLength(64);

    const docx = validateResumeUploadBytes(DOCX_BYTES, 'docx');
    expect(docx.ext).toBe('docx');
    expect(docx.contentType).toBe(
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );

    expect(() => validateResumeUploadBytes(new Uint8Array(0))).toThrow(StorageValidationError);
    expect(() => validateResumeUploadBytes(new TextEncoder().encode('#!/bin/sh\necho hi'))).toThrow(
      StorageValidationError,
    );
    expect(() => validateResumeUploadBytes(PDF_BYTES, 'docx')).toThrow(StorageValidationError);

    const oversized = new Uint8Array(MAX_RESUME_UPLOAD_BYTES + 1);
    oversized.set(PDF_BYTES, 0);
    expect(() => validateResumeUploadBytes(oversized)).toThrow(StorageValidationError);
  });

  it('uploads with SSE AES256, signs 300s GET URLs, and recursively deletes tenant prefix', async () => {
    const objects = new Map<string, Uint8Array>();
    const sentCommands: SupportedS3Command[] = [];
    let listCallCount = 0;

    const executor: S3CommandExecutor = {
      send: async (cmd: SupportedS3Command): Promise<unknown> => {
        sentCommands.push(cmd);
        if (cmd instanceof HeadBucketCommand || cmd instanceof CreateBucketCommand) return {};
        if (cmd instanceof PutObjectCommand) {
          objects.set(cmd.input.Key ?? '', cmd.input.Body as Uint8Array);
          return {};
        }
        if (cmd instanceof ListObjectsV2Command) {
          const prefix = cmd.input.Prefix ?? '';
          const token = cmd.input.ContinuationToken;
          const matching = [...objects.keys()]
            .filter((k) => k.startsWith(prefix) && (!token || k > token))
            .sort();
          listCallCount += 1;
          if (listCallCount === 1 && matching.length > 1) {
            const firstKey = matching[0] ?? '';
            return {
              Contents: [{ Key: firstKey }],
              IsTruncated: true,
              NextContinuationToken: firstKey,
            };
          }
          return {
            Contents: matching.map((Key) => ({ Key })),
            IsTruncated: false,
          };
        }
        if (cmd instanceof DeleteObjectsCommand) {
          for (const entry of cmd.input.Delete?.Objects ?? []) {
            if (entry.Key) objects.delete(entry.Key);
          }
          return { Errors: [] };
        }
        return {};
      },
    };

    const presignedCalls: Array<{ bucket: string; key: string; expiresIn: number }> = [];
    const config = loadR2ConfigFromEnv({
      S3_ENDPOINT_URL: 'http://localhost:9000',
      R2_BUCKET_NAME: 'jobsautopilot-artifacts',
      R2_ACCESS_KEY_ID: 'ja_minio_dev',
      R2_SECRET_ACCESS_KEY: 'ja_minio_dev_secret_123',
      R2_SIGNED_URL_TTL_SECONDS: '300',
    });

    const storage = createR2StorageService(config, {
      executor,
      presign: async (bucket, key, expiresIn) => {
        presignedCalls.push({ bucket, key, expiresIn });
        return `http://localhost:9000/${bucket}/${key}?X-Amz-Expires=${expiresIn}`;
      },
    });

    await storage.ensureBucket();
    const pdfReceipt = await storage.uploadResume({
      userId: USER_ID,
      docId: DOC_ID,
      bytes: PDF_BYTES,
      expectedExt: 'pdf',
    });
    await storage.uploadResume({
      userId: USER_ID,
      docId: 'doc-2',
      bytes: DOCX_BYTES,
      expectedExt: 'docx',
    });
    await storage.uploadResume({
      userId: OTHER_USER_ID,
      docId: 'other-doc',
      bytes: PDF_BYTES,
    });

    const putCmd = sentCommands.find((c): c is PutObjectCommand => c instanceof PutObjectCommand);
    expect(putCmd?.input.ServerSideEncryption).toBe('AES256');
    expect(pdfReceipt.serverSideEncryption).toBe('AES256');
    expect(pdfReceipt.key).toBe(`users/${USER_ID}/resumes/${DOC_ID}.pdf`);

    const signedUrl = await storage.getSignedResumeDownloadUrl(USER_ID, DOC_ID, 'pdf');
    expect(signedUrl).toContain(`X-Amz-Expires=${STORAGE_PRESIGN_TTL_SECONDS}`);
    expect(presignedCalls[0]).toEqual({
      bucket: 'jobsautopilot-artifacts',
      key: `users/${USER_ID}/resumes/${DOC_ID}.pdf`,
      expiresIn: 300,
    });

    await expect(
      storage.getSignedDownloadUrl(`users/${OTHER_USER_ID}/resumes/other-doc.pdf`, USER_ID),
    ).rejects.toThrow(StorageValidationError);
    await expect(
      storage.getSignedResumeDownloadUrl(USER_ID, DOC_ID, 'pdf', 301),
    ).rejects.toThrow(StorageValidationError);

    const purge = await storage.deleteUserPrefix(USER_ID);
    expect(purge.prefix).toBe(`users/${USER_ID}/`);
    expect(purge.deletedCount).toBe(2);
    expect([...objects.keys()]).toEqual([`users/${OTHER_USER_ID}/resumes/other-doc.pdf`]);
  });

  it('produces real SigV4 pre-signed GET URLs with 300s expiry locally and fails loudly on batch delete errors', async () => {
    const config = loadR2ConfigFromEnv({
      S3_ENDPOINT_URL: 'http://localhost:9000',
      R2_BUCKET_NAME: 'jobsautopilot-artifacts',
      R2_ACCESS_KEY_ID: 'ja_minio_dev',
      R2_SECRET_ACCESS_KEY: 'ja_minio_dev_secret_123',
    });
    const realSignerStorage = createR2StorageService(config);
    const url = await realSignerStorage.getSignedResumeDownloadUrl(USER_ID, DOC_ID, 'pdf');
    expect(url).toContain('http://localhost:9000/jobsautopilot-artifacts/');
    expect(url).toContain('X-Amz-Expires=300');
    expect(url).toContain('X-Amz-Signature=');

    const failingStorage = createR2StorageService(config, {
      executor: {
        send: async (cmd) => {
          if (cmd instanceof ListObjectsV2Command) {
            return { Contents: [{ Key: `users/${USER_ID}/resumes/${DOC_ID}.pdf` }], IsTruncated: false };
          }
          if (cmd instanceof DeleteObjectsCommand) {
            return { Errors: [{ Key: `users/${USER_ID}/resumes/${DOC_ID}.pdf`, Message: 'AccessDenied' }] };
          }
          return {};
        },
      },
      presign: async () => 'http://unused',
    });
    await expect(failingStorage.deleteUserPrefix(USER_ID)).rejects.toThrow(StorageOperationError);
  });

  it('supports optional LIVE_MINIO_URL integration hook cleanly', async () => {
    const liveUrl = process.env['LIVE_MINIO_URL'];
    const endpointUrl = liveUrl ?? 'http://127.0.0.1:9000';
    const storage = createR2StorageService(
      loadR2ConfigFromEnv({
        S3_ENDPOINT_URL: endpointUrl,
        R2_BUCKET_NAME: 'jobsautopilot-artifacts',
        R2_ACCESS_KEY_ID: process.env['R2_ACCESS_KEY_ID'] ?? 'ja_minio_dev',
        R2_SECRET_ACCESS_KEY: process.env['R2_SECRET_ACCESS_KEY'] ?? 'ja_minio_dev_secret_123',
      }),
    );
    if (!liveUrl) {
      const url = await storage.getSignedResumeDownloadUrl(USER_ID, DOC_ID, 'pdf');
      expect(url).toContain('http://127.0.0.1:9000/jobsautopilot-artifacts/');
      return;
    }
    await storage.ensureBucket();
    await storage.uploadResume({ userId: USER_ID, docId: DOC_ID, bytes: PDF_BYTES });
    const url = await storage.getSignedResumeDownloadUrl(USER_ID, DOC_ID, 'pdf');
    const response = await fetch(url);
    expect(response.ok).toBe(true);
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(PDF_BYTES);
    const purged = await storage.deleteUserPrefix(USER_ID);
    expect(purged.deletedCount).toBeGreaterThanOrEqual(1);
  });
});
