import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST as consumeRelay } from '../../src/app/api/v1/relay/sessions/consume/route';
import { MobileTriageDeck } from '../../src/components/apply-relay/mobile-triage-deck';
import {
  EmailApplyComposer,
  buildMailtoHref,
} from '../../src/components/apply-relay/email-apply-composer';
import {
  SG_APAC_MANUAL_NOTICE,
  GuidedCopyKit,
} from '../../src/components/copy-kit/guided-copy-kit';
import {
  RELAY_TTL_MS,
  consumeRelaySession,
  createRelaySession,
  resetRelaySessionStore,
  s256ChallengeFromVerifier,
} from '../../src/components/apply-relay/relay-session-store';

const JOBS = [
  {
    id: '550e8400-e29b-41d4-a716-446655440010',
    title: 'SRE',
    company: 'Coastline',
    countryPack: 'sg_apac',
    applyTier: 0 as const,
  },
];

afterEach(() => {
  resetRelaySessionStore();
});

describe('mobile triage deck', () => {
  it('exposes 48px-class tap targets for approve and skip', () => {
    render(<MobileTriageDeck jobs={JOBS} onApprove={vi.fn()} onSkip={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Skip' }).className).toContain('min-h-12');
    expect(screen.getByRole('button', { name: 'Approve' }).className).toContain('min-h-12');
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  });
});

describe('guided copy kit', () => {
  it('shows the Singpass manual submit notice for sg_apac', () => {
    render(
      <GuidedCopyKit
        countryPack="sg_apac"
        applyUrl="https://example.com"
        pdfLabel="PDF"
        fields={[{ label: 'Name', value: 'Sam' }]}
      />,
    );
    expect(screen.getByText(SG_APAC_MANUAL_NOTICE)).toBeTruthy();
  });
});

describe('email apply composer', () => {
  it('builds a mailto href and never calls fetch to send', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const draft = {
      to: 'hire@example.com',
      subject: 'Role',
      body: 'Hello',
      replyTo: 'me@example.com',
      bccTrack: 'token@track.jobsautopilot.co',
    };
    const href = buildMailtoHref(draft);
    expect(href.startsWith('mailto:')).toBe(true);
    expect(href).toContain('subject=');
    render(<EmailApplyComposer draft={draft} pdfLink="https://files.example/cv.pdf" />);
    const link = screen.getByRole('link', { name: 'Compose in mail app' });
    expect(link.getAttribute('href')).toBe(href);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});

describe('relay session consume', () => {
  it('returns HTTP 410 when the token is expired', async () => {
    const verifier =
      'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-';
    const challenge = s256ChallengeFromVerifier(verifier);
    const created = createRelaySession({
      userId: '550e8400-e29b-41d4-a716-446655440099',
      codeChallenge: challenge,
      jobIds: ['550e8400-e29b-41d4-a716-446655440010'],
      now: new Date(Date.now() - RELAY_TTL_MS - 1_000),
    });
    const gone = consumeRelaySession(created.token, verifier);
    expect(gone.status).toBe('gone');
    const response = await consumeRelay(
      new Request('http://localhost/api/v1/relay/sessions/consume', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token: created.token, code_verifier: verifier }),
      }),
    );
    expect(response.status).toBe(410);
  });

  it('returns HTTP 410 when the token was already consumed', async () => {
    const verifier =
      'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-';
    const challenge = s256ChallengeFromVerifier(verifier);
    const created = createRelaySession({
      userId: '550e8400-e29b-41d4-a716-446655440099',
      codeChallenge: challenge,
      jobIds: ['550e8400-e29b-41d4-a716-446655440010'],
    });
    expect(consumeRelaySession(created.token, verifier).status).toBe('ok');
    const response = await consumeRelay(
      new Request('http://localhost/api/v1/relay/sessions/consume', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token: created.token, code_verifier: verifier }),
      }),
    );
    expect(response.status).toBe(410);
  });
});