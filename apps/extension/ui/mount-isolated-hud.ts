import hudCss from './hud.css?raw';
import { ShadowHud, type ShadowHudProps } from './shadow-hud';
import { createRoot } from 'react-dom/client';
import { createElement } from 'react';

const HUD_HOST_ID = 'ja-isolated-hud-host';
let propertySheetHoisted = false;

const PROPERTY_RULE_RE = /@property\s+[\s\S]*?\}/gu;

export function hoistTailwindPropertyDeclarations(cssText: string): void {
  if (propertySheetHoisted || typeof document === 'undefined') return;
  const blocks = cssText.match(PROPERTY_RULE_RE);
  if (!blocks?.length) return;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(blocks.join('\n'));
  const target = document.adoptedStyleSheets;
  document.adoptedStyleSheets = [...target, sheet];
  propertySheetHoisted = true;
}

export function ensureHudHost(doc: Document): HTMLElement {
  const existing = doc.getElementById(HUD_HOST_ID);
  if (existing) return existing;
  const host = doc.createElement('div');
  host.id = HUD_HOST_ID;
  doc.documentElement.appendChild(host);
  return host;
}

export function mountIsolatedHud(doc: Document, props: ShadowHudProps): () => void {
  hoistTailwindPropertyDeclarations(hudCss);
  const host = ensureHudHost(doc);
  const shadow = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(hudCss);
  shadow.adoptedStyleSheets = [sheet];

  let mountNode = shadow.querySelector('[data-ja-hud-mount]');
  if (!mountNode) {
    mountNode = doc.createElement('div');
    mountNode.setAttribute('data-ja-hud-mount', 'true');
    shadow.appendChild(mountNode);
  }

  const root = createRoot(mountNode);
  root.render(createElement(ShadowHud, props));

  return () => {
    root.unmount();
    host.remove();
  };
}