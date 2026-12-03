import type { AtsAdapter, FillPlanItem, ProfileBasics } from '../adapters/types';
import {
  classifyField,
  elementSnapshot,
  isSensitiveLabel,
  labelForControl,
  type FieldSnapshot,
} from './honeypot-filter';

type DomView = {
  document: Document;
  getComputedStyle: (node: Element) => CSSStyleDeclaration;
};

export function hasCaptchaFrame(doc: Document): boolean {
  const iframes = doc.querySelectorAll('iframe');
  for (const frame of iframes) {
    const src = (frame.getAttribute('src') ?? '').toLowerCase();
    if (/recaptcha|hcaptcha|turnstile|arkose/.test(src)) return true;
  }
  return false;
}

function escapeSelectorValue(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(value);
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function selectorFor(el: Element): string {
  const id = el.getAttribute('id');
  if (id) return `#${escapeSelectorValue(id)}`;
  const name = el.getAttribute('name');
  if (name) return `[name="${name.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"]`;
  return el.tagName.toLowerCase();
}

function contactValue(
  snapshot: FieldSnapshot,
  profile: ProfileBasics,
  type: string,
): string | null {
  const blob = `${snapshot.labelText ?? ''} ${snapshot.name ?? ''} ${snapshot.id ?? ''}`.toLowerCase();
  if (/\b(full\s*)?name\b/.test(blob) || snapshot.name === 'name') return profile.name;
  if (/\bemail\b/.test(blob) || type === 'email') return profile.email;
  if (/\b(phone|mobile|tel)\b/.test(blob) || type === 'tel') return profile.phone;
  return null;
}

function isSubmitControl(el: Element): boolean {
  if (el.matches('input[type="submit"], button[type="submit"]')) return true;
  const text = (el.getAttribute('value') ?? el.textContent ?? '').toLowerCase();
  return /\b(submit|apply)\b/.test(text) && el.matches('button, input');
}

function walkFields(root: ParentNode, out: Element[] = []): Element[] {
  const nodes = root.querySelectorAll('input, textarea, select');
  nodes.forEach((node) => out.push(node));
  const nodeType = (root as { nodeType?: number }).nodeType;
  if (nodeType === 9 || nodeType === 11) {
    root.querySelectorAll('*').forEach((host) => {
      if (host.shadowRoot) walkFields(host.shadowRoot, out);
    });
  } else if ((root as Element).shadowRoot) {
    walkFields((root as Element).shadowRoot as ParentNode, out);
  }
  return out;
}

export function planFillFromDocument(
  view: DomView,
  adapter: AtsAdapter,
  profile: ProfileBasics,
): FillPlanItem[] {
  const doc = view.document;
  const scope = adapter.rootSelector
    ? (doc.querySelector(adapter.rootSelector) ?? doc)
    : doc;
  const plan: FillPlanItem[] = [];
  for (const el of walkFields(scope)) {
    if (!el.tagName) continue;
    if (isSubmitControl(el)) continue;
    const snap = elementSnapshot(el, view);
    snap.labelText = labelForControl(el, doc);
    const kind = classifyField(snap);
    const sel = selectorFor(el);
    if (kind === 'skip_honeypot') {
      plan.push({ selector: sel, value: '', action: 'skip_honeypot' });
      continue;
    }
    if (kind === 'skip_sensitive' || isSensitiveLabel(snap.labelText ?? '')) {
      plan.push({ selector: sel, value: '', action: 'skip_sensitive' });
      continue;
    }
    const type = el.getAttribute('type') ?? 'text';
    const value = contactValue(snap, profile, type);
    if (value) plan.push({ selector: sel, value, action: 'set_value' });
  }
  return plan;
}

export function planFill(
  html: string,
  adapter: AtsAdapter,
  profile: ProfileBasics,
  parseHtml: (markup: string, url: string) => DomView,
): FillPlanItem[] {
  const view = parseHtml(html, adapter.fixtureUrl);
  return planFillFromDocument(view, adapter, profile);
}

export function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  const proto =
    el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  const desc = Object.getOwnPropertyDescriptor(proto, 'value');
  desc?.set?.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new Event('blur', { bubbles: true }));
}