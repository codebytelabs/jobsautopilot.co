import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import {
  BdiRun,
  DensityProvider,
  getMotionTransition,
  MOTION_TRANSITIONS,
  shouldIgnoreSingleKeyShortcut,
  useDensity,
} from '../src/index';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const TOKENS_CSS_PATH = resolve(TEST_DIR, '../src/styles/tokens.css');

function DensityProbe(): ReactElement {
  const {
    density,
    toggleDensity,
    singleKeyShortcutsEnabled,
    toggleSingleKeyShortcuts,
  } = useDensity();

  return (
    <div>
      <span data-testid="density-value">{density}</span>
      <span data-testid="shortcuts-value">{String(singleKeyShortcutsEnabled)}</span>
      <button type="button" onClick={toggleDensity}>
        Toggle Density
      </button>
      <button type="button" onClick={toggleSingleKeyShortcuts}>
        Toggle Shortcuts
      </button>
      <input aria-label="Filter jobs" />
      <div contentEditable suppressContentEditableWarning data-testid="editable-note">
        Draft note
      </div>
    </div>
  );
}

describe('Design System Tokens & RTL Contract', () => {
  const tokensCss = readFileSync(TOKENS_CSS_PATH, 'utf8');

  it('defines Tailwind v4 @theme with Gallery Daylight (Light) and Graphite Studio (Dark) OKLCH tokens', () => {
    expect(tokensCss).toContain("@import 'tailwindcss';");
    expect(tokensCss).toContain('@theme {');

    // Light (Gallery Daylight v7)
    expect(tokensCss).toContain('oklch(0.988 0.002 250)');
    expect(tokensCss).toContain('oklch(0.455 0.195 260)');
    expect(tokensCss).toContain('oklch(0.475 0.115 163)');
    expect(tokensCss).toContain('oklch(0.495 0.13 58)');
    expect(tokensCss).toContain('oklch(0.475 0.165 302)');
    expect(tokensCss).toContain('oklch(0.498 0.188 27)');

    // Dark (Cockpit Obsidian v4)
    expect(tokensCss).toContain('oklch(0.152 0.01 264)');
    expect(tokensCss).toContain('oklch(0.685 0.162 262)');
    expect(tokensCss).toContain('oklch(0.515 0.208 264)');
    expect(tokensCss).toContain('oklch(0.745 0.145 163)');
    expect(tokensCss).toContain('oklch(0.795 0.148 76)');
    expect(tokensCss).toContain('oklch(0.755 0.138 302)');
    expect(tokensCss).toContain('oklch(0.71 0.165 23)');
  });

  it('enforces RTL typography, 48px touch minimum, scroll-margin-block, reduced motion, and zero physical CSS', () => {
    expect(tokensCss).toContain('--tap-min: 48px;');
    expect(tokensCss).toContain('scroll-margin-block: 88px;');
    expect(tokensCss).toContain('font-family: var(--font-arabic);');
    expect(tokensCss).toContain('letter-spacing: 0px !important;');
    expect(tokensCss).toContain('line-height: 1.72;');
    expect(tokensCss).toContain('@media (prefers-reduced-motion: reduce)');

    expect(tokensCss).not.toMatch(
      /\b(margin-left|margin-right|padding-left|padding-right|border-left|border-right)\s*:/i,
    );
    expect(tokensCss).not.toMatch(/\btext-align\s*:\s*(left|right)\b/i);
    expect(tokensCss).not.toMatch(/linear-gradient|purple/i);
  });

  it('isolates numeric/currency/UUID runs inside <bdi dir="ltr"> with tabular-nums in Arabic RTL', () => {
    render(
      <div dir="rtl" lang="ar">
        <p>
          الراتب: <BdiRun>AED 28,000 / mo</BdiRun> · المرجع: <BdiRun>F-042</BdiRun> · البريد:{' '}
          <BdiRun>u_8k2p@track.jobsautopilot.co</BdiRun>
        </p>
      </div>,
    );

    const salaryBdi = screen.getByText('AED 28,000 / mo');
    const factBdi = screen.getByText('F-042');
    expect(salaryBdi.tagName.toLowerCase()).toBe('bdi');
    expect(salaryBdi).toHaveAttribute('dir', 'ltr');
    expect(salaryBdi).toHaveClass('tabular-nums');
    expect(factBdi).toHaveAttribute('dir', 'ltr');
  });

  it('toggles Calm/Command density via Cmd+. / Ctrl+. and honors WCAG 2.1.4 single-key shortcut toggle', () => {
    render(
      <DensityProvider>
        <DensityProbe />
      </DensityProvider>,
    );

    expect(screen.getByTestId('density-value')).toHaveTextContent('calm');
    expect(document.documentElement.dataset.density).toBe('calm');

    fireEvent.keyDown(window, { key: '.', metaKey: true });
    expect(screen.getByTestId('density-value')).toHaveTextContent('command');
    expect(document.documentElement.dataset.density).toBe('command');
    expect(window.localStorage.getItem('ja_density')).toBe('command');

    fireEvent.keyDown(window, { key: '.', ctrlKey: true });
    expect(screen.getByTestId('density-value')).toHaveTextContent('calm');

    // Disable single-key shortcuts (WCAG 2.1.4)
    fireEvent.click(screen.getByRole('button', { name: 'Toggle Shortcuts' }));
    expect(screen.getByTestId('shortcuts-value')).toHaveTextContent('false');
    expect(window.localStorage.getItem('ja_single_key_shortcuts')).toBe('false');

    const jEvent = new KeyboardEvent('keydown', { key: 'j' });
    expect(shouldIgnoreSingleKeyShortcut(jEvent, false)).toBe(true);
    expect(shouldIgnoreSingleKeyShortcut(jEvent, true)).toBe(false);

    // Input and contenteditable elements always suppress single-key shortcuts even when enabled
    const input = screen.getByLabelText('Filter jobs');
    const inputKeyEvent = new KeyboardEvent('keydown', { key: 'a' });
    Object.defineProperty(inputKeyEvent, 'target', { value: input });
    expect(shouldIgnoreSingleKeyShortcut(inputKeyEvent, true)).toBe(true);

    const editable = screen.getByTestId('editable-note');
    const editableKeyEvent = new KeyboardEvent('keydown', { key: 's' });
    Object.defineProperty(editableKeyEvent, 'target', { value: editable });
    expect(shouldIgnoreSingleKeyShortcut(editableKeyEvent, true)).toBe(true);

    // Modifier-gated Cmd+. remains functional when single-key shortcuts are disabled
    fireEvent.keyDown(window, { key: '.', metaKey: true });
    expect(screen.getByTestId('density-value')).toHaveTextContent('command');
  });

  it('returns reduced motion transition when prefers-reduced-motion is active', () => {
    expect(getMotionTransition(false, 'snap')).toEqual(MOTION_TRANSITIONS.snap);
    expect(getMotionTransition(true, 'snap')).toEqual(MOTION_TRANSITIONS.reduced);
  });
});
