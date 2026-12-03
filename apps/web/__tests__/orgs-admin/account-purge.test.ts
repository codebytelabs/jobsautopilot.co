import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { PURGE_CONFIRM, webPurgePlan } from '../../src/app/api/v1/privacy/purge/plan';

describe('account purge planning', () => {
  const userId = '33333333-3333-4333-8333-333333333333';
  const email = 'member@example.com';

  it('rejects confirm text that is not DELETE_MY_ACCOUNT', () => {
    const plan = webPurgePlan('please-delete', email, userId);
    expect(plan.ok).toBe(false);
    if (!plan.ok) expect(plan.code).toBe('CONFIRM_REQUIRED');
  });

  it('builds r2 prefix, audit hash, and zero remaining rows', () => {
    const plan = webPurgePlan(PURGE_CONFIRM, email, userId);
    expect(plan.ok).toBe(true);
    if (!plan.ok) return;
    expect(plan.r2_prefix).toBe(`users/${userId}/`);
    expect(plan.user_rows_remaining).toBe(0);
    expect(plan.audit_receipt.email_sha256).toBe(createHash('sha256').update(email).digest('hex'));
    expect(plan.audit_receipt.scope).toBe('full_account_erasure');
  });
});