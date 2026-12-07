import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { render } from '@testing-library/react';
import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import {
  BRAND_MARK_GEOMETRY,
  type BrandDirection,
  BrandLogo,
  getMatchTone,
  getProvenanceTone,
  getStageTone,
  TONE_BADGE_CLASSES,
} from '../src/index';

interface OklchColor {
  l: number;
  c: number;
  h: number;
}

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const TOKENS_CSS_PATH = resolve(TEST_DIR, '../src/styles/tokens.css');

const FOREGROUND_TOKENS = [
  '--ink-primary',
  '--ink-secondary',
  '--ink-tertiary',
  '--signal-cobalt',
  '--signal-emerald',
  '--signal-amber',
  '--signal-plum',
  '--signal-crimson',
] as const;

const BACKGROUND_TOKENS = ['--bg-canvas', '--bg-surface'] as const;

function parseThemeTokens(css: string, selector: string): Map<string, OklchColor> {
  const markerIndex = css.indexOf(selector);
  if (markerIndex === -1) {
    throw new Error(`Theme selector not found in tokens.css: ${selector}`);
  }
  const openBrace = css.indexOf('{', markerIndex);
  const closeBrace = css.indexOf('\n}', openBrace);
  const block = css.slice(openBrace, closeBrace);
  const tokens = new Map<string, OklchColor>();
  const tokenRe = /(--[a-z-]+)\s*:\s*oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)/g;
  for (const match of block.matchAll(tokenRe)) {
    const name = match[1];
    if (!name) continue;
    tokens.set(name, {
      l: Number(match[2]),
      c: Number(match[3]),
      h: Number(match[4]),
    });
  }
  return tokens;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function oklchToRelativeLuminance(color: OklchColor): number {
  const hRad = (color.h * Math.PI) / 180;
  const a = color.c * Math.cos(hRad);
  const b = color.c * Math.sin(hRad);
  const lPrime = color.l + 0.3963377774 * a + 0.2158037573 * b;
  const mPrime = color.l - 0.1055613458 * a - 0.0638541728 * b;
  const sPrime = color.l - 0.0894841775 * a - 1.291485548 * b;
  const l = lPrime * lPrime * lPrime;
  const m = mPrime * mPrime * mPrime;
  const s = sPrime * sPrime * sPrime;
  const rLin = clamp01(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  const gLin = clamp01(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  const bLin = clamp01(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
  return 0.2126 * rLin + 0.7152 * gLin + 0.0722 * bLin;
}

function contrastRatio(fg: OklchColor, bg: OklchColor): number {
  const lum1 = oklchToRelativeLuminance(fg);
  const lum2 = oklchToRelativeLuminance(bg);
  return (Math.max(lum1, lum2) + 0.05) / (Math.min(lum1, lum2) + 0.05);
}

function requireToken(tokens: Map<string, OklchColor>, name: string): OklchColor {
  const token = tokens.get(name);
  if (!token) {
    throw new Error(`Missing OKLCH token: ${name}`);
  }
  return token;
}

describe('v4 Brand OKLCH Contrast, Logo Geometry & Semantic Telemetry', () => {
  const tokensCss = readFileSync(TOKENS_CSS_PATH, 'utf8');

  it.each([
    { mode: 'light', selector: "[data-theme='light']" },
    { mode: 'dark', selector: "[data-theme='dark']" },
  ])('satisfies >= 4.5:1 WCAG 2.2 AA contrast in $mode mode for ink, signals, and cobalt CTAs', ({ selector }) => {
    const tokens = parseThemeTokens(tokensCss, selector);

    for (const bgName of BACKGROUND_TOKENS) {
      const bg = requireToken(tokens, bgName);
      for (const fgName of FOREGROUND_TOKENS) {
        const fg = requireToken(tokens, fgName);
        expect(contrastRatio(fg, bg), `${fgName} vs ${bgName}`).toBeGreaterThanOrEqual(4.5);
      }
    }

    const onCobalt = requireToken(tokens, '--ink-on-cobalt');
    const cobaltBtn = requireToken(tokens, '--signal-cobalt-btn');
    expect(contrastRatio(onCobalt, cobaltBtn), '--ink-on-cobalt vs --signal-cobalt-btn').toBeGreaterThanOrEqual(4.5);
  });

  it('renders <BrandLogo /> with zero <text> in <svg> and optical small/primary geometry cuts', () => {
    const directions: readonly BrandDirection[] = ['flight_delta', 'parallel_loops', 'archival_seal'];

    for (const direction of directions) {
      for (const size of ['sm', 'md'] as const) {
        const { container, unmount } = render(createElement(BrandLogo, { variant: 'lockup', size, direction }));
        const svg = container.querySelector('svg');
        expect(svg).not.toBeNull();
        expect(svg?.querySelectorAll('text')).toHaveLength(0);

        const expectedCut = size === 'sm' ? 'small' : 'primary';
        expect(svg).toHaveAttribute('data-cut', expectedCut);
        expect(svg).toHaveAttribute('data-direction', direction);

        const paths = Array.from(svg?.querySelectorAll('path') ?? []).map((el) => el.getAttribute('d'));
        const expectedPaths = BRAND_MARK_GEOMETRY[direction][expectedCut].map((layer) => layer.d);
        expect(paths).toEqual(expectedPaths);

        if (direction === 'flight_delta') {
          expect(paths[0]).toContain(size === 'sm' ? 'M12 50' : 'M14 52');
        }
        unmount();
      }
    }
  });

  it('maps match scores, application stages, and provenance kinds deterministically', () => {
    expect(getMatchTone(92)).toEqual({ tone: 'emerald', label: 'Strong Fit', className: TONE_BADGE_CLASSES.emerald });
    expect(getMatchTone(75)).toEqual({ tone: 'cobalt', label: 'Good Fit', className: TONE_BADGE_CLASSES.cobalt });
    expect(getMatchTone(60)).toEqual({ tone: 'amber', label: 'Stretch', className: TONE_BADGE_CLASSES.amber });
    expect(getMatchTone(40)).toEqual({ tone: 'neutral', label: 'Low Fit', className: TONE_BADGE_CLASSES.neutral });

    expect(getStageTone('screening').tone).toBe('plum');
    expect(getStageTone('interview').tone).toBe('plum');
    expect(getStageTone('offer').tone).toBe('emerald');
    expect(getStageTone('needs_1_click').tone).toBe('amber');
    expect(getStageTone('needs_1_click').className).toContain('ring-amber-ring/40');

    const verifiedClasses = getProvenanceTone('verified_fact');
    expect(verifiedClasses).toBe(TONE_BADGE_CLASSES.emerald);
    expect(verifiedClasses).toContain('text-emerald');
    expect(verifiedClasses).toContain('bg-emerald-tint');
    expect(verifiedClasses).toContain('border-emerald-border');
  });
});
