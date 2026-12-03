import { describe, expect, it, beforeEach } from 'vitest';
import {
  consumePublicRateLimit,
  resetPublicRateLimits,
} from '../../src/app/api/public/tools/rate-limit';

describe('public tools rate limit', () => {
  beforeEach(() => {
    resetPublicRateLimits();
  });

  it('allows visa search up to 30 requests per minute', () => {
    for (let i = 0; i < 30; i += 1) {
      expect(consumePublicRateLimit('visa-search', 'test-ip', 30).allowed).toBe(true);
    }
    expect(consumePublicRateLimit('visa-search', 'test-ip', 30).allowed).toBe(false);
  });

  it('allows ghost check up to 5 requests per minute', () => {
    for (let i = 0; i < 5; i += 1) {
      expect(consumePublicRateLimit('ghost-check', 'ghost-ip', 5).allowed).toBe(true);
    }
    expect(consumePublicRateLimit('ghost-check', 'ghost-ip', 5).allowed).toBe(false);
  });

  it('isolates buckets per tool and client', () => {
    expect(consumePublicRateLimit('cv-lint', 'a', 5).allowed).toBe(true);
    expect(consumePublicRateLimit('linkedin-audit', 'a', 5).allowed).toBe(true);
    expect(consumePublicRateLimit('cv-lint', 'b', 5).allowed).toBe(true);
  });
});