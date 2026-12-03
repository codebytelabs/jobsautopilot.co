export type FieldClassification = 'fill' | 'skip_sensitive' | 'skip_honeypot';

export type FieldSnapshot = {
  labelText?: string;
  name?: string;
  id?: string;
  ariaHidden?: string | null;
  display?: string;
  visibility?: string;
  opacity?: string;
  width?: number;
  height?: number;
  rectLeft?: number;
  rectTop?: number;
  tabIndex?: number | null;
};

const SENSITIVE_RE =
  /\b(eeo|gender|race|veteran|disability|ethnic|criminal|felony|signature|background\s*check|legal\s*attestation|demographic)\b/i;

export function isSensitiveLabel(text: string): boolean {
  return SENSITIVE_RE.test(text);
}

function isHoneypot(snapshot: FieldSnapshot): boolean {
  if (snapshot.ariaHidden === 'true') return true;
  if (snapshot.display === 'none') return true;
  if (snapshot.visibility === 'hidden') return true;
  if (snapshot.opacity === '0' || snapshot.opacity === '0%') return true;
  if (
    snapshot.width !== undefined &&
    snapshot.height !== undefined &&
    snapshot.width > 0 &&
    snapshot.height > 0 &&
    snapshot.width <= 1 &&
    snapshot.height <= 1
  ) {
    return true;
  }
  if ((snapshot.rectLeft ?? 0) < -1000) return true;
  return false;
}

export function classifyField(snapshot: FieldSnapshot): FieldClassification {
  if (isHoneypot(snapshot)) return 'skip_honeypot';
  const blob = `${snapshot.labelText ?? ''} ${snapshot.name ?? ''} ${snapshot.id ?? ''}`;
  if (isSensitiveLabel(blob)) return 'skip_sensitive';
  return 'fill';
}

function escapeSelectorValue(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(value);
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function labelForControl(el: Element, doc: Document): string {
  const id = el.getAttribute('id');
  if (id) {
    const label = doc.querySelector(`label[for="${escapeSelectorValue(id)}"]`);
    if (label?.textContent) return label.textContent.trim();
  }
  const parent = el.closest('label');
  if (parent?.textContent) return parent.textContent.trim();
  return el.getAttribute('aria-label')?.trim() ?? '';
}

export function elementSnapshot(
  el: HTMLElement,
  view: { getComputedStyle: (node: Element) => CSSStyleDeclaration },
): FieldSnapshot {
  const style = view.getComputedStyle(el);
  const rect = el.getBoundingClientRect();
  return {
    labelText: el.getAttribute('data-label') ?? undefined,
    name: el.getAttribute('name') ?? undefined,
    id: el.getAttribute('id') ?? undefined,
    ariaHidden: el.getAttribute('aria-hidden'),
    display: style.display,
    visibility: style.visibility,
    opacity: style.opacity,
    width: rect.width,
    height: rect.height,
    rectLeft: rect.left,
    rectTop: rect.top,
    tabIndex: el.tabIndex,
  };
}