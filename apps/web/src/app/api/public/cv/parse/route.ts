import { extractResumeFromBytes } from '../../../../../lib/cv/extract-resume-text';
import { parseResumeTextToBaseCv, suggestLoopsFromBaseCv } from '../../../../../lib/cv/parse-cv';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_CV_BYTES = Math.floor(4.4 * 1024 * 1024);

function isUploadFile(entry: unknown): entry is File {
  return typeof entry === 'object' && entry !== null && typeof (entry as File).arrayBuffer === 'function';
}

export async function POST(request: Request): Promise<Response> {
  try {
    const form = await request.formData();
    const entry = form.get('file');
    if (!isUploadFile(entry)) {
      return Response.json({ ok: false, error: 'FILE_REQUIRED', message: 'Upload a PDF or DOCX resume.' }, { status: 400 });
    }
    if (entry.size === 0 || entry.size > MAX_CV_BYTES) {
      return Response.json({ ok: false, error: 'INVALID_SIZE', message: 'Resume must be non-empty and under 4.4 MB.' }, { status: 400 });
    }
    const bytes = new Uint8Array(await entry.arrayBuffer());
    const extracted = await extractResumeFromBytes(bytes, entry.name || 'resume.docx');
    if (!extracted.ok) {
      return Response.json({ ok: false, error: extracted.code, message: extracted.message }, { status: extracted.status });
    }
    const baseCv = parseResumeTextToBaseCv(extracted.text, entry.name || 'resume.docx');
    const suggestedLoops = suggestLoopsFromBaseCv(baseCv);
    return Response.json({ ok: true, parser: extracted.parser, charCount: extracted.text.length, baseCv, suggestedLoops }, { status: 200 });
  } catch {
    return Response.json({ ok: false, error: 'PARSE_FAILED', message: 'Failed to read the uploaded file.' }, { status: 400 });
  }
}
