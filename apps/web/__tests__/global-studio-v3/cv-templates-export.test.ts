import { describe, expect, it } from 'vitest';
import { buildSampleCvCompilerInput, compileLatexCv } from '@ja/core/tailoring';
import { GET } from '../../src/app/api/public/cv/templates/route';

function templateRequest(format: 'tex' | 'html' | 'docx', archetype = 'eu_dach_a4'): Request {
  return new Request(`http://localhost/api/public/cv/templates?format=${format}&archetype=${archetype}`);
}

describe('GET /api/public/cv/templates (GS-14)', () => {
  it('returns 200 with non-empty tex, html, and docx bodies', async () => {
    const tex = await GET(templateRequest('tex', 'eu_dach_a4'));
    expect(tex.status).toBe(200);
    const texBody = await tex.text();
    expect(texBody.trim().length).toBeGreaterThan(40);

    const html = await GET(templateRequest('html'));
    expect(html.status).toBe(200);
    const htmlBody = await html.text();
    expect(htmlBody.trim().length).toBeGreaterThan(40);
    expect(html.headers.get('content-type')).toMatch(/text\/html/i);

    const docx = await GET(templateRequest('docx'));
    expect(docx.status).toBe(200);
    const docxBuf = await docx.arrayBuffer();
    expect(docxBuf.byteLength).toBeGreaterThan(200);
    expect(docx.headers.get('content-type')).toMatch(/wordprocessingml/i);
  });

  it('escapes percent signs in compiled LaTeX output', async () => {
    const compiled = compileLatexCv(buildSampleCvCompilerInput('eu_dach_a4'));
    expect(compiled).toContain('42\\%');
    expect(compiled).not.toMatch(/[^\\]%/);

    const res = await GET(templateRequest('tex', 'eu_dach_a4'));
    const body = await res.text();
    expect(body).toContain('42\\%');
  });
});