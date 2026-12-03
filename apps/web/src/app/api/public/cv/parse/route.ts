import mammoth from 'mammoth';
import { extractText } from 'unpdf';
import { parseResumeTextToBaseCv, suggestLoopsFromBaseCv } from '../../../../../lib/cv/parse-cv';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_CV_BYTES = 5 * 1024 * 1024;

function isPdfBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
}

function isDocxBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}

async function extractResumeText(bytes: Uint8Array, name: string): Promise<{ text: string; parser: string } | null> {
  const lower = name.toLowerCase();
  if (isPdfBytes(bytes)) {
    const out = await extractText(bytes, { mergePages: true });
    return { text: typeof out.text === 'string' ? out.text : '', parser: 'unpdf' };
  }
  if (isDocxBytes(bytes)) {
    const out = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    return { text: out.value ?? '', parser: 'mammoth' };
  }
  if (lower.endsWith('.txt') || lower.endsWith('.md')) {
    return { text: Buffer.from(bytes).toString('utf8'), parser: 'plain_text' };
  }
  return null;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const form = await request.formData();
    const entry = form.get('file');
    if (!(entry instanceof File)) {
      return Response.json({ ok: false, error: 'FILE_REQUIRED', message: 'Upload a PDF or DOCX resume.' }, { status: 400 });
    }
    if (entry.size === 0 || entry.size > MAX_CV_BYTES) {
      return Response.json({ ok: false, error: 'INVALID_SIZE', message: 'Resume must be under 5 MB.' }, { status: 400 });
    }
    const bytes = new Uint8Array(await entry.arrayBuffer());
    const extracted = await extractResumeText(bytes, entry.name);
    if (!extracted) {
      return Response.json({ ok: false, error: 'UNSUPPORTED_FORMAT', message: 'Please upload a valid .pdf or .docx file.' }, { status: 400 });
    }
    if (extracted.text.trim().length < 20) {
      return Response.json({ ok: false, error: 'EMPTY_TEXT', message: 'Could not extract readable text from this file.' }, { status: 422 });
    }
    const baseCv = parseResumeTextToBaseCv(extracted.text, entry.name);
    const suggestedLoops = suggestLoopsFromBaseCv(baseCv);
    return Response.json({ ok: true, parser: extracted.parser, charCount: extracted.text.length, baseCv, suggestedLoops }, { status: 200 });
  } catch {
    return Response.json({ ok: false, error: 'PARSE_FAILED', message: 'Failed to read the uploaded file.' }, { status: 400 });
  }
}
