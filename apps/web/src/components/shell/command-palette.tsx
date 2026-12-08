'use client';

import {
  CommandPalette as UiCommandPalette, CommandPaletteEmpty, CommandPaletteGroup,
  CommandPaletteInput, CommandPaletteItem, CommandPaletteList,
  CommandPaletteSeparator, CommandPaletteShortcut,
} from '@ja/ui';
import {
  Briefcase, Calculator, CheckCircle2, Compass, FileCheck2, FileText, LayoutTemplate,
  Radar, Rows3, Search, Settings, ShieldCheck, SlidersHorizontal, SunMoon, Zap, type LucideIcon,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type ReactElement } from 'react';
import { useSyncedDensity, useSyncedTheme, type DensityMode, type ThemeMode } from '../../lib/theme/theme-density-script';

interface PaletteCommand {
  id: string;
  label: string;
  icon: LucideIcon;
  keywords: string[];
  shortcut?: string;
}

const NAV_COMMANDS: readonly (PaletteCommand & { href: string })[] = [
  { id: 'studio', href: '/studio', label: 'Studio', icon: LayoutTemplate, keywords: ['studio', 'tailor', 'diff', 'cv'] },
  { id: 'autopilot', href: '/autopilot', label: 'Autopilot Command', icon: Radar, keywords: ['autopilot', 'loops', 'command'] },
  { id: 'jobs', href: '/jobs', label: 'Jobs Portal', icon: Briefcase, keywords: ['jobs', 'portal', 'matches'] },
  { id: 'applications', href: '/applications', label: 'Applied Tracker', icon: CheckCircle2, keywords: ['applied', 'tracker', 'kanban'] },
  { id: 'profiles', href: '/profiles', label: 'My Profiles & CVs', icon: FileText, keywords: ['profiles', 'cvs', 'resume', 'facts'] },
  { id: 'offers', href: '/offers', label: 'Offer Calculator', icon: Calculator, keywords: ['offers', 'salary', 'compensation'] },
  { id: 'tools', href: '/tools', label: 'Free Verification Tools', icon: Compass, keywords: ['tools', 'free', 'verification'] },
  { id: 'visa', href: '/tools/visa-checker', label: 'Visa Sponsor Checker', icon: ShieldCheck, keywords: ['visa', 'sponsor', 'check'] },
  { id: 'cv-lint', href: '/tools/cv-lint', label: 'CV Standards Linter', icon: FileCheck2, keywords: ['cv', 'lint', 'ats', 'standards'] },
  { id: 'onboarding', href: '/onboarding', label: 'Setup Wizard', icon: SlidersHorizontal, keywords: ['onboarding', 'setup', 'wizard'] },
  { id: 'settings', href: '/settings', label: 'Settings', icon: Settings, keywords: ['settings', 'preferences', 'account'] },
];

export interface CommandPaletteTriggerProps {
  onClick: () => void;
  open?: boolean | undefined;
  className?: string | undefined;
}

export interface CommandPaletteModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRunCycle?: (() => void) | undefined;
}

export interface WorkspaceCommandPaletteProps {
  onRunCycle?: (() => void) | undefined;
  className?: string | undefined;
}

export function CommandPaletteTrigger({ onClick, open = false, className }: CommandPaletteTriggerProps): ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      aria-expanded={open}
      title="Search / Jump (⌘K)"
      className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-md border border-border-strong bg-surface ps-2.5 pe-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle ${className ?? ''}`}
    >
      <Search className="size-3.5 shrink-0 text-ink-secondary" aria-hidden="true" />
      <span>Search / Jump</span>
      <kbd aria-hidden="true" className="ms-auto rounded border border-border-strong bg-surface px-1.5 py-0.5 font-mono text-[10px] leading-none text-ink-secondary">
        ⌘K
      </kbd>
    </button>
  );
}

function buildActionItems(
  theme: ThemeMode,
  density: DensityMode,
  actions: { onToggleTheme: () => void; onToggleDensity: () => void; onRunCycle: () => void },
): (PaletteCommand & { onSelect: () => void; accent?: boolean })[] {
  return [
    { id: 'action:theme', label: 'Switch Theme (Light / Dark)', icon: SunMoon, keywords: ['theme', 'light', 'dark', 'mode'], shortcut: theme === 'dark' ? 'Light' : 'Dark', onSelect: actions.onToggleTheme },
    { id: 'action:density', label: 'Toggle Calm / Command Density', icon: Rows3, keywords: ['density', 'calm', 'command', 'compact'], shortcut: density === 'calm' ? 'Command · ⌘.' : 'Calm · ⌘.', onSelect: actions.onToggleDensity },
    { id: 'action:cycle', label: 'Run Autopilot Cycle', icon: Zap, keywords: ['autopilot', 'run', 'cycle', 'apply'], shortcut: 'Run', onSelect: actions.onRunCycle, accent: true },
  ];
}

function WorkspaceActionsGroup(props: {
  theme: ThemeMode;
  density: DensityMode;
  onToggleTheme: () => void;
  onToggleDensity: () => void;
  onRunCycle: () => void;
}): ReactElement {
  const items = buildActionItems(props.theme, props.density, props);
  return (
    <CommandPaletteGroup heading="Workspace Actions">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <CommandPaletteItem key={item.id} value={item.id} keywords={item.keywords} onSelect={item.onSelect}>
            <Icon className={`size-4 shrink-0 ${item.accent ? 'text-cobalt' : 'text-ink-secondary'}`} aria-hidden="true" />
            <span>{item.label}</span>
            <CommandPaletteShortcut>{item.shortcut}</CommandPaletteShortcut>
          </CommandPaletteItem>
        );
      })}
    </CommandPaletteGroup>
  );
}

function NavigationCommandsGroup({ onNavigate }: { onNavigate: (href: string) => void }): ReactElement {
  return (
    <CommandPaletteGroup heading="Navigation">
      {NAV_COMMANDS.map((item) => {
        const Icon = item.icon;
        return (
          <CommandPaletteItem key={item.href} value={`nav:${item.href} ${item.label}`} keywords={item.keywords} onSelect={() => onNavigate(item.href)}>
            <Icon className="size-4 shrink-0 text-ink-secondary" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
            <CommandPaletteShortcut><bdi dir="ltr">{item.href}</bdi></CommandPaletteShortcut>
          </CommandPaletteItem>
        );
      })}
    </CommandPaletteGroup>
  );
}

export function CommandPaletteModal({ open, onOpenChange, onRunCycle }: CommandPaletteModalProps): ReactElement {
  const router = useRouter();
  const { theme, toggleTheme } = useSyncedTheme();
  const { density, toggleDensity } = useSyncedDensity();
  const closeAfter = (fn: () => void): void => { fn(); onOpenChange(false); };
  const handleRunCycle = (): void => {
    if (onRunCycle) onRunCycle();
    else router.push('/autopilot');
  };

  return (
    <UiCommandPalette open={open} onOpenChange={onOpenChange}>
      <CommandPaletteInput ariaLabel="Search pages and workspace actions" placeholder="Jump to a route or run an action…" />
      <CommandPaletteList>
        <CommandPaletteEmpty>No matching routes or actions.</CommandPaletteEmpty>
        <WorkspaceActionsGroup
          theme={theme}
          density={density}
          onToggleTheme={() => closeAfter(toggleTheme)}
          onToggleDensity={() => closeAfter(toggleDensity)}
          onRunCycle={() => closeAfter(handleRunCycle)}
        />
        <CommandPaletteSeparator />
        <NavigationCommandsGroup onNavigate={(href) => closeAfter(() => router.push(href))} />
      </CommandPaletteList>
    </UiCommandPalette>
  );
}

export function CommandPalette({ onRunCycle, className }: WorkspaceCommandPaletteProps): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <>
      <CommandPaletteTrigger onClick={() => setOpen(true)} open={open} className={className} />
      <CommandPaletteModal open={open} onOpenChange={setOpen} onRunCycle={onRunCycle} />
    </>
  );
}
