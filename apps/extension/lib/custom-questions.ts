import { classifyField, elementSnapshot, isSensitiveLabel, labelForControl } from './honeypot-filter';

export type DraftableField = {
  field_id: string;
  label: string;
  input_type: string;
};

type ViewLike = {
  document: Document;
  getComputedStyle: (node: Element) => CSSStyleDeclaration;
};

function fieldId(el: Element): string {
  return el.getAttribute('id') ?? el.getAttribute('name') ?? el.tagName.toLowerCase();
}

export function collectDraftableQuestions(view: ViewLike): DraftableField[] {
  const doc = view.document;
  const out: DraftableField[] = [];
  for (const el of doc.querySelectorAll('textarea')) {
  if (!(el instanceof HTMLElement)) continue;
    const snap = elementSnapshot(el, view);
    snap.labelText = labelForControl(el, doc);
    const kind = classifyField(snap);
    if (kind !== 'fill') continue;
    const label = snap.labelText ?? '';
    if (isSensitiveLabel(label)) continue;
    out.push({
      field_id: fieldId(el),
      label,
      input_type: 'textarea',
    });
  }
  return out;
}

export const AMBER_REVIEW_RING = '2px solid var(--signal-amber-ring, #D97706)';