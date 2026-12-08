import crypto from 'node:crypto';
import { CV_ARCHETYPES } from '../../packages/core/src/country/archetype-resolver';
import { generateDocxBuffer } from '../../packages/core/src/docx/generator';
import { generatePdfBuffer } from '../../packages/core/src/server/pdf';
import {
  buildCanonicalCvDocument,
  compileLatexCv,
  compileMarkdownCv,
  compilePrintHtmlCv,
  restitchCvForJob,
} from '../../packages/core/src/tailoring';
import { compileRenderCvYaml } from '../../packages/core/src/tailoring/rendercv-yaml';
import { INITIAL_AUTOPILOT_STATE } from '../../apps/web/src/lib/autopilot/seed-state';
import { buildTailoredDocxPayload } from '../../apps/web/src/lib/cv/build-docx-payload';

const THEMES = [
  'classic_engineering',
  'engineering_ats',
  'harvard_finance',
  'modern_minimal',
  'executive_international',
];
const ARCHETYPES = Object.keys(CV_ARCHETYPES);
const FORBIDDEN_SNIPPETS = [
  'candidate@jobsautopilot.co',
  '000-0000',
  'Tailored for ',
  'Verified strengths:',
  'Compensation:',
];

function assertCleanText(text, label) {
  for (const snippet of FORBIDDEN_SNIPPETS) {
    if (text.includes(snippet)) {
      throw new Error(`${label} leaked forbidden snippet: ${snippet}`);
    }
  }
}

async function main() {
  const { baseCv, loops, jobs, applications, answerVault } = INITIAL_AUTOPILOT_STATE;
  const app = applications[0];
  const loop = loops[0];
  const job = jobs[0];
  const packet = restitchCvForJob(baseCv, loop, job);
  const themePdfDigests = new Set();
  let combinations = 0;

  for (const theme of THEMES) {
    for (const archetype of ARCHETYPES) {
      const policy = CV_ARCHETYPES[archetype];
      const doc = buildCanonicalCvDocument({ baseCv, packet, archetype, theme, vault: answerVault });
      const payload = buildTailoredDocxPayload(app, baseCv, { archetype, theme, vault: answerVault });
      const pdfBytes = await generatePdfBuffer(payload, { paperSize: policy.paperSize, theme }, doc);
      const pdfHead = Buffer.from(pdfBytes.slice(0, 5)).toString('ascii');
      if (pdfHead !== '%PDF-' || pdfBytes.byteLength < 1500) {
        throw new Error(`Invalid PDF for ${archetype}/${theme}: bytes=${pdfBytes.byteLength}`);
      }
      if (archetype === 'americas_letter') {
        themePdfDigests.add(crypto.createHash('sha256').update(pdfBytes).digest('hex'));
      }
      const docxBytes = await generateDocxBuffer(doc, { theme });
      if (docxBytes[0] !== 0x50 || docxBytes[1] !== 0x4b || docxBytes.byteLength < 4000) {
        throw new Error(`Invalid DOCX for ${archetype}/${theme}`);
      }
      const compilerInput = { baseCv, loop, packet, archetype, theme, vault: answerVault };
      const tex = compileLatexCv(compilerInput);
      const html = compilePrintHtmlCv(compilerInput);
      const md = compileMarkdownCv(compilerInput);
      const yaml = compileRenderCvYaml(doc);
      if (!tex.includes('{titlesec}') || !tex.includes('\\resumeSubheading')) {
        throw new Error(`LaTeX missing Jake structure for ${archetype}/${theme}`);
      }
      if (!html.includes('<!DOCTYPE html>') || !html.includes('@page')) {
        throw new Error(`Print HTML invalid for ${archetype}/${theme}`);
      }
      if (!yaml.includes('cv:') || !yaml.includes('design:')) {
        throw new Error(`RenderCV YAML invalid for ${archetype}/${theme}`);
      }
      assertCleanText(tex, `tex:${archetype}/${theme}`);
      assertCleanText(html, `html:${archetype}/${theme}`);
      assertCleanText(md, `md:${archetype}/${theme}`);
      assertCleanText(yaml, `yaml:${archetype}/${theme}`);
      combinations += 1;
    }
  }

  if (themePdfDigests.size !== THEMES.length) {
    throw new Error(`Expected ${THEMES.length} distinct theme PDFs, got ${themePdfDigests.size}`);
  }
  console.log(`CV_EXPORT_AUDIT_OK combinations=${combinations} distinct_pdf_themes=${themePdfDigests.size}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
