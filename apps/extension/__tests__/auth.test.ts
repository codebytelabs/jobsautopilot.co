import { describe, expect, it } from 'vitest';
import {
  MemoryTokenStore,
  createVerifier,
  pkceChallengeMethod,
  pkceChallengeS256,
} from '../lib/auth';
import { pkceMatches, s256Challenge } from '../../web/src/lib/auth/pkce';

describe('extension PKCE S256', () => {
  it('creates a verifier and matching S256 challenge', async () => {
    const verifier = createVerifier();
    expect(verifier.length).toBeGreaterThanOrEqual(43);
    expect(pkceChallengeMethod()).toBe('S256');
    const challenge = await pkceChallengeS256(verifier);
    expect(pkceMatches(verifier, challenge)).toBe(true);
    expect(challenge).toBe(s256Challenge(verifier));
  });

  it('stores tokens in memory without chrome APIs', async () => {
    const store = new MemoryTokenStore();
    await store.setAccessToken('access');
    await store.setRefreshToken('refresh');
    expect(await store.getAccessToken()).toBe('access');
    expect(await store.getRefreshToken()).toBe('refresh');
    await store.clear();
    expect(await store.getAccessToken()).toBeNull();
  });
});