import { hasCaptchaFrame, setNativeValue } from './filler';
import { classifyField, elementSnapshot, isSensitiveLabel, labelForControl } from './honeypot-filter';
import {
  QUICK_FILL_FORM_WAIT_MS,
  type MinimalCandidateBasics,
  type QuickFillAckStatus,
} from './quick-fill-protocol';

export type SafeContactKey = 'name' | 'email' | 'phone' | 'linkedin' | 'github' | 'portfolio';

export interface AshbyFillResult {
  status: Exclude<QuickFillAckStatus, 'expired'>;
  filledCount: number;
  skippedCount: number;
  reason?: string;
}

export interface DomViewLike {
  document: Document;
  getComputedStyle: (node: Element) => CSSStyleDeclaration;
}

const NON_FILLABLE_TYPES = new Set([
  'hidden',
  'file',
  'submit',
  'button',
  'reset',
  'image',
  'checkbox',
  'radio',
  'password',
  'range',
  'color',
  'date',
  'datetime-local',
  'month',
  'week',
  'time',
]);

const EXTRA_BLOCKED_LABEL_RE =
  /\b(work\s*auth(orization)?|authorized\s*to\s*work|visa|sponsor(ship)?|citizenship|citizen|right\s*to\s*work|relocat(e|ion)|consent|privacy|terms|agree|acknowledge|location|city|country|address|postal|zip|salary|compensation|pay\s*expectation|notice\s*period|start\s*date|availability|pronouns|date\s*of\s*birth|dob|ssn|social\s*security|passport|national\s*id|cover\s*letter|why\s*do\s*you)\b/i;

const LOGIN_TEXT_RE = /\b(sign\s*in|log\s*in|password\s*required|create\s*an\s*account)\b/i;

export function hasLoginWall(doc: Document): boolean {
  if (doc.querySelector('input[type="password"]')) return true;
  const heading = doc.querySelector('h1, h2, [role="heading"]')?.textContent ?? '';
  const hasAppForm = Boolean(doc.querySelector('form[data-testid="application-form"]'));
  return !hasAppForm && LOGIN_TEXT_RE.test(heading);
}

function isBlockedLabel(text: string): boolean {
  return isSensitiveLabel(text) || EXTRA_BLOCKED_LABEL_RE.test(text);
}

function fieldBlob(el: Element, doc: Document): string {
  const label = labelForControl(el, doc);
  const name = el.getAttribute('name') ?? '';
  const id = el.getAttribute('id') ?? '';
  const placeholder = el.getAttribute('placeholder') ?? '';
  return `${label} ${name} ${id} ${placeholder}`.toLowerCase();
}

function matchAllowlistedKey(el: Element, doc: Document): SafeContactKey | null {
  const type = (el.getAttribute('type') ?? 'text').toLowerCase();
  const blob = fieldBlob(el, doc);
  if (isBlockedLabel(blob)) return null;
  if (/\b(linkedin|linked\s*in)\b/.test(blob)) return 'linkedin';
  if (/\b(github|git\s*hub)\b/.test(blob)) return 'github';
  if (/\b(portfolio|personal\s*site|website)\b/.test(blob)) return 'portfolio';
  if (type === 'email' || /\bemail\b/.test(blob)) return 'email';
  if (type === 'tel' || /\b(phone|mobile|tel|telephone)\b/.test(blob)) return 'phone';
  if (/\b(full\s*)?name\b/.test(blob) && !/\b(company|employer|preferred|first|last|middle|legal)\s*name\b/.test(blob)) {
    return 'name';
  }
  return null;
}

function valueForKey(basics: MinimalCandidateBasics, key: SafeContactKey): string | null {
  const map: Record<SafeContactKey, string | undefined> = {
    name: basics.name,
    email: basics.email,
    phone: basics.phone,
    linkedin: basics.linkedinUrl,
    github: basics.githubUrl,
    portfolio: basics.portfolioUrl,
  };
  const val = map[key]?.trim();
  return val ? val : null;
}

function isControlManuallyDirty(el: Element, dirtyControls: ReadonlySet<Element>): boolean {
  return dirtyControls.has(el) || el.getAttribute('data-ja-user-edited') === '1';
}

function isInputElementFillable(el: Element): el is HTMLInputElement {
  if (el.tagName !== 'INPUT') return false;
  const input = el as HTMLInputElement;
  const type = (input.getAttribute('type') ?? 'text').toLowerCase();
  if (NON_FILLABLE_TYPES.has(type)) return false;
  if (input.disabled || input.readOnly) return false;
  return true;
}

export function trackManualEdits(root: Document): {
  dirty: Set<Element>;
  dispose: () => void;
} {
  const dirty = new Set<Element>();
  const onEdit = (event: Event): void => {
    if (event.target instanceof Element) dirty.add(event.target);
  };
  root.addEventListener('input', onEdit, true);
  root.addEventListener('keydown', onEdit, true);
  return {
    dirty,
    dispose: (): void => {
      root.removeEventListener('input', onEdit, true);
      root.removeEventListener('keydown', onEdit, true);
    },
  };
}

function classifyAshbyCandidates(
  form: Element,
  view: DomViewLike,
  dirty: ReadonlySet<Element>,
): { byKey: Map<SafeContactKey, HTMLInputElement[]>; skippedCount: number } {
  const byKey = new Map<SafeContactKey, HTMLInputElement[]>();
  let skippedCount = 0;
  for (const el of form.querySelectorAll('input, textarea, select')) {
    if (!isInputElementFillable(el)) {
      skippedCount += 1;
      continue;
    }
    const snap = elementSnapshot(el, view);
    snap.labelText = labelForControl(el, view.document);
    if (classifyField(snap) !== 'fill') {
      skippedCount += 1;
      continue;
    }
    if (el.value.trim().length > 0 || isControlManuallyDirty(el, dirty)) {
      skippedCount += 1;
      continue;
    }
    const key = matchAllowlistedKey(el, view.document);
    if (!key) {
      skippedCount += 1;
      continue;
    }
    const list = byKey.get(key) ?? [];
    list.push(el);
    byKey.set(key, list);
  }
  return { byKey, skippedCount };
}

export function applyAshbyQuickFill(
  view: DomViewLike,
  basics: MinimalCandidateBasics,
  dirty: ReadonlySet<Element> = new Set(),
): AshbyFillResult {
  const doc = view.document;
  if (hasCaptchaFrame(doc)) {
    return { status: 'blocked', filledCount: 0, skippedCount: 0, reason: 'captcha' };
  }
  if (hasLoginWall(doc)) {
    return { status: 'blocked', filledCount: 0, skippedCount: 0, reason: 'login_wall' };
  }
  const form = doc.querySelector('form[data-testid="application-form"]');
  if (!form) {
    return { status: 'unsupported', filledCount: 0, skippedCount: 0, reason: 'unsupported_form' };
  }
  const { byKey, skippedCount: initialSkipped } = classifyAshbyCandidates(form, view, dirty);
  let filledCount = 0;
  let skippedCount = initialSkipped;
  for (const [key, elements] of byKey.entries()) {
    if (elements.length !== 1) {
      skippedCount += elements.length;
      continue;
    }
    const target = elements[0]!;
    const value = valueForKey(basics, key);
    if (!value) {
      skippedCount += 1;
      continue;
    }
    setNativeValue(target, value);
    filledCount += 1;
  }
  if (filledCount === 0) {
    return { status: 'no_fields', filledCount: 0, skippedCount, reason: 'no_matching_fields' };
  }
  return { status: 'filled', filledCount, skippedCount };
}

export function waitForAshbyForm(
  doc: Document,
  timeoutMs = QUICK_FILL_FORM_WAIT_MS,
): Promise<{ ready: true } | { ready: false; reason: 'captcha' | 'login_wall' | 'form_timeout' }> {
  if (hasCaptchaFrame(doc)) return Promise.resolve({ ready: false, reason: 'captcha' });
  if (hasLoginWall(doc)) return Promise.resolve({ ready: false, reason: 'login_wall' });
  if (doc.querySelector('form[data-testid="application-form"]')) {
    return Promise.resolve({ ready: true });
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (res: { ready: true } | { ready: false; reason: 'captcha' | 'login_wall' | 'form_timeout' }): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      observer?.disconnect();
      resolve(res);
    };
    const check = (): void => {
      if (hasCaptchaFrame(doc)) finish({ ready: false, reason: 'captcha' });
      else if (hasLoginWall(doc)) finish({ ready: false, reason: 'login_wall' });
      else if (doc.querySelector('form[data-testid="application-form"]')) finish({ ready: true });
    };
    const observer = typeof MutationObserver === 'function' ? new MutationObserver(check) : null;
    observer?.observe(doc.documentElement ?? doc, { childList: true, subtree: true });
    const timer = setTimeout(() => finish({ ready: false, reason: 'form_timeout' }), timeoutMs);
  });
}
