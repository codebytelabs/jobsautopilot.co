import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';
import { GET } from '../../src/app/api/v1/preferences/route';
import { middleware } from '../../src/middleware';

vi.mock('@ja/db', async () => {
  const actual = await vi.importActual<typeof import('@ja/db')>('@ja/db');
  return {
    ...actual,
    getDb: (): never => {
      throw new Error('DATABASE_URL must not be required');
    },
    withTenantContext: (): never => {
      throw new Error('withTenantContext should not run');
    },
  };
});

describe('tenant auth wall', () => {
  it('returns 401 for an unauthenticated preferences request', async () => {
    const response = await GET(new Request('http://localhost/api/v1/preferences'));
    expect(response.status).toBe(401);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe('UNAUTHORIZED');
  });

  it('middleware returns 401 for unauthenticated /api/v1 requests', () => {
    const response = middleware(new NextRequest('http://localhost/api/v1/preferences'));
    expect(response.status).toBe(401);
    expect(response.headers.get('x-request-id')).toBeTruthy();
    expect(response.headers.get('content-security-policy')).toContain("default-src 'self'");
    expect(response.headers.get('strict-transport-security')).toContain('max-age=63072000');
    expect(response.headers.get('x-frame-options')).toBe('DENY');
  });

  it('leaves the extension token exchange outside the cookie wall', () => {
    const response = middleware(new NextRequest('http://localhost/api/v1/auth/extension/token'));
    expect(response.status).not.toBe(401);
  });
});
