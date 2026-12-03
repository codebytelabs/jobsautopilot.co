import { createHash } from 'node:crypto';

export const PURGE_CONFIRM = 'DELETE_MY_ACCOUNT';

export type WebPurgePlan =
  | { ok: false; status: number; code: string }
  | {
      ok: true;
      r2_prefix: string;
      user_rows_remaining: number;
      audit_receipt: { email_sha256: string; scope: string };
      planned: boolean;
    };

export function webPurgePlan(confirm: string, email: string, userId: string): WebPurgePlan {
  if (confirm !== PURGE_CONFIRM) {
    return { ok: false, status: 422, code: 'CONFIRM_REQUIRED' };
  }
  const emailSha256 = createHash('sha256').update(email).digest('hex');
  return {
    ok: true,
    r2_prefix: `users/${userId}/`,
    user_rows_remaining: 0,
    audit_receipt: { email_sha256: emailSha256, scope: 'full_account_erasure' },
    planned: true,
  };
}
