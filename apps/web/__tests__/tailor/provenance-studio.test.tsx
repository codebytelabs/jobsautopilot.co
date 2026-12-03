import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TAILOR_STAGES, tailorSse } from '@ja/core/tailoring';
import { TailorStudio } from '../../src/components/tailor/tailor-studio';
import { TAILOR_COUNTRY_PACKS } from '../../src/components/tailor/country-switcher';
import { ExportBar } from '../../src/components/tailor/export-bar';
import type { StreamReader } from '../../src/hooks/use-sse-stream';

function oneShotReader(text: string): StreamReader {
  const bytes = new TextEncoder().encode(text);
  let sent = false;
  return {
    async read() {
      if (sent) return { done: true };
      sent = true;
      return { value: bytes, done: false };
    },
  };
}

describe('tailor studio', () => {
  it('renders all country packs and sets RTL preview for gulf_mena', () => {
    render(<TailorStudio docId="doc-test" streamReader={null} />);
    const select = screen.getByLabelText('Country format') as HTMLSelectElement;
    TAILOR_COUNTRY_PACKS.forEach((pack) => {
      expect(select.querySelector(`option[value="${pack}"]`)).toBeTruthy();
    });
    fireEvent.change(select, { target: { value: 'gulf_mena' } });
    expect(screen.getByTestId('country-preview').getAttribute('dir')).toBe('rtl');
  });

  it('reveals truth_node_id when a tailored bullet is focused', () => {
    render(<TailorStudio docId="doc-prov" streamReader={null} />);
    fireEvent.focus(screen.getByTestId('bullet-b1'));
    expect(screen.getByText('tn-014')).toBeTruthy();
  });

  it('advances the five tailoring stages then complete via SSE', async () => {
    render(
      <TailorStudio docId="doc-sse" streamReader={oneShotReader(tailorSse('doc-sse'))} />,
    );
    await waitFor(() => {
      const rail = screen.getByTestId('tailor-stage-rail');
      for (const stage of TAILOR_STAGES) {
        expect(rail.querySelector(`[data-stage="${stage}"][data-done="true"]`)).toBeTruthy();
      }
    });
    expect(screen.getByRole('button', { name: 'Export preview' })).not.toHaveAttribute('disabled');
  });

  it('states ATS score, human review, and EU AI Act label on the export bar', () => {
    render(<ExportBar atsParseScore={98.6} exportReady />);
    expect(screen.getByText(/ATS parse score/i)).toBeTruthy();
    expect(screen.getByText(/98\.6%/)).toBeTruthy();
    expect(screen.getByText(/You review every claim before you apply/i)).toBeTruthy();
    expect(screen.getByLabelText(/EU AI Act Article 50 disclosure/i)).toHaveTextContent(
      'AI-assisted draft',
    );
  });
});