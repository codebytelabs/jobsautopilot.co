// @vitest-environment node
import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { CV_ARCHETYPES, type CanonicalArchetypeId } from '@ja/core/country';
import type { CvVisualTheme } from '@ja/core/types';
import { POST as exportDocxPost } from '../../src/app/api/public/export-docx/route';
import { POST as exportPdfPost } from '../../src/app/api/public/export-pdf/route';
import { INITIAL_AUTOPILOT_STATE } from '../../src/lib/autopilot/seed-state';
import { buildTailoredDocxPayload } from '../../src/lib/cv/build-docx-payload';

const THEMES: readonly CvVisualTheme[] = [
  'classic_engineering',
  'engineering_ats',
  'harvard_finance',
  'modern_minimal',
  'executive_international',
];

describe('CV Craft v6 Exports & Standards (CV-08)', () => {
  it('generates 5 distinct visually styled PDFs from POST /api/public/export-pdf', async () => {
    const hashes = new Set<string>();
    for (const theme of THEMES) {
      const req = new Request('http://localhost/api/public/export-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          application: INITIAL_AUTOPILOT_STATE.applications[0],
          baseCv: INITIAL_AUTOPILOT_STATE.baseCv,
          archetype: 'americas_letter',
          theme,
          answerVault: INITIAL_AUTOPILOT_STATE.answerVault,
        }),
      });
      const res = await exportPdfPost(req);
      expect(res.status).toBe(200);
      expect(res.headers.get('Content-Type')).toBe('application/pdf');
      const bytes = new Uint8Array(await res.arrayBuffer());
      expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
      hashes.add(crypto.createHash('sha256').update(bytes).digest('hex'));
    }
    expect(hashes.size).toBe(5);
  });

  it('exports valid theme-aware DOCX across archetypes without placeholder contacts', async () => {
    const archetypes: CanonicalArchetypeId[] = ['americas_letter', 'uk_commonwealth_a4', 'global_universal_a4'];
    for (const archetype of archetypes) {
      const payload = buildTailoredDocxPayload(
        INITIAL_AUTOPILOT_STATE.applications[0]!,
        INITIAL_AUTOPILOT_STATE.baseCv,
        { archetype, theme: 'harvard_finance', vault: INITIAL_AUTOPILOT_STATE.answerVault },
      );
      expect(payload.contact.email).toBe('alex.rivera@example.invalid');
      expect(payload.contact.email).not.toContain('jobsautopilot.co');
      expect(JSON.stringify(payload)).not.toContain('Tailored for ');
      expect(JSON.stringify(payload)).not.toContain('Compensation:');
      if (archetype === 'global_universal_a4') {
        expect(CV_ARCHETYPES[archetype].paperSize).toBe('A4');
        expect(payload.country_pack).not.toBe('us');
      }
      const req = new Request('http://localhost/api/public/export-docx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          application: INITIAL_AUTOPILOT_STATE.applications[0],
          baseCv: INITIAL_AUTOPILOT_STATE.baseCv,
          archetype,
          theme: 'harvard_finance',
          answerVault: INITIAL_AUTOPILOT_STATE.answerVault,
        }),
      });
      const res = await exportDocxPost(req);
      expect(res.status).toBe(200);
      const buf = Buffer.from(await res.arrayBuffer());
      expect(buf.subarray(0, 2).toString('ascii')).toBe('PK');
      expect(buf.byteLength).toBeGreaterThan(4000);
    }
  });
});
