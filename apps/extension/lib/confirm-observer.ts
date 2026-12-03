export type ConfirmSignal = {
  url: string;
  bodyText: string;
};

const CONFIRM_HINT_RE =
  /\b(thank you for applying|application received|successfully submitted|we received your application)\b/i;

export function detectHumanConfirmation(signal: ConfirmSignal): boolean {
  return CONFIRM_HINT_RE.test(signal.bodyText) || /\/confirmation|\/thank-you/i.test(signal.url);
}

export type UrlWatch = {
  lastUrl: string;
  onUrlChange: (url: string) => void;
};

export function createUrlWatcher(startUrl: string, onUrlChange: (url: string) => void): UrlWatch {
  return { lastUrl: startUrl, onUrlChange };
}

export function bumpUrlWatcher(watch: UrlWatch, nextUrl: string): void {
  if (watch.lastUrl !== nextUrl) {
    watch.lastUrl = nextUrl;
    watch.onUrlChange(nextUrl);
  }
}

export function observeDomMutations(
  target: Node,
  onChange: () => void,
): { disconnect: () => void } {
  if (typeof MutationObserver === 'undefined') {
    return { disconnect: () => undefined };
  }
  const obs = new MutationObserver(() => onChange());
  obs.observe(target, { childList: true, subtree: true, characterData: true });
  return { disconnect: () => obs.disconnect() };
}