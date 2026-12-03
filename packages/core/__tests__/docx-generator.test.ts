import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { generateDocxBuffer, type DocxResumePayload } from '../src/docx/generator';

describe('docx generator', () => {
  it('writes Letter for the US pack and keeps the contact line', async () => {
    const xml = await documentXml(await generateDocxBuffer(payload('us', 'Built compilers')));
    expect(xml).toContain('w:w="12240"');
    expect(xml).toContain('Built compilers');
    expect(xml).toContain('ada@example.com');
  });

  it('writes A4 for the UK pack', async () => {
    const xml = await documentXml(await generateDocxBuffer(payload('uk', 'London delivery')));
    expect(xml).toContain('w:w="11906"');
    expect(xml).toContain('London delivery');
  });

  it('keeps Arabic text for gulf_mena', async () => {
    const xml = await documentXml(await generateDocxBuffer(payload('gulf_mena', 'مهندس برمجيات')));
    expect(xml).toContain('مهندس برمجيات');
    expect(recall(xml, ['مهندس برمجيات', 'ada@example.com'])).toBeGreaterThanOrEqual(0.98);
  });
});

function payload(country: DocxResumePayload['country_pack'], line: string): DocxResumePayload {
  return {
    country_pack: country,
    contact: {
      full_name: 'Ada Lovelace',
      email: 'ada@example.com',
      phone: '+1 555 0100',
      location: 'Boston',
    },
    sections: [{ key: 'summary', heading: 'Summary', paragraphs: [line], entries: [] }],
  };
}

async function documentXml(buffer: Buffer): Promise<string> {
  const dir = mkdtempSync(join(tmpdir(), 'ja-docx-'));
  const file = join(dir, 'cv.docx');
  writeFileSync(file, buffer);
  const xml = execFileSync('unzip', ['-p', file, 'word/document.xml'], { encoding: 'utf8' });
  rmSync(dir, { recursive: true, force: true });
  return xml;
}

function recall(xml: string, tokens: readonly string[]): number {
  const hits = tokens.filter((token) => xml.includes(token)).length;
  return hits / tokens.length;
}
