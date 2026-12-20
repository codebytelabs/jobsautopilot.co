'use client';

import type { AutopilotWorkspaceState } from '@ja/core/types';
import { BrandLogo } from '@ja/ui';
import {
  Briefcase, CheckCircle2, FileText, LayoutTemplate, Radar,
  Scale, Settings, SlidersHorizontal, Users, type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactElement } from 'react';
import { useAutopilot } from '../../lib/autopilot/autopilot-provider';

type SidebarCounts = { activeLoops: number; openJobs: number; appliedTotal: number };

interface NavTabItem { href: string; label: string; mobileLabel: string; icon: LucideIcon }

const MAIN_NAV_TABS: readonly NavTabItem[] = [
  { href: '/studio', label: 'Studio', mobileLabel: 'Studio', icon: LayoutTemplate },
  { href: '/autopilot', label: 'Autopilot', mobileLabel: 'Autopilot', icon: Radar },
  { href: '/jobs', label: 'Jobs Portal', mobileLabel: 'Jobs', icon: Briefcase },
  { href: '/applications', label: 'Applied', mobileLabel: 'Applied', icon: CheckCircle2 },
  { href: '/profiles', label: 'My Profiles & CVs', mobileLabel: 'Profiles', icon: FileText },
];

const UTILITY_NAV_LINKS: readonly NavTabItem[] = [
  { href: '/offers', label: 'Offers', mobileLabel: 'Offers', icon: Scale },
  { href: '/referrals', label: 'Referrals', mobileLabel: 'Referrals', icon: Users },
  { href: '/settings', label: 'Settings', mobileLabel: 'Settings', icon: Settings },
];

function isTabActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function resolveTabBadge(href: string, counts: SidebarCounts): number | null {
  if (href === '/autopilot') return counts.activeLoops;
  if (href === '/jobs') return counts.openJobs;
  if (href === '/applications') return counts.appliedTotal;
  return null;
}

function SidebarNavRow(props: {
  item: NavTabItem; active: boolean; badge: number | null;
}): ReactElement {
  const Icon = props.item.icon;
  const activeStyle = props.active
    ? 'border-s-2 border-cobalt bg-cobalt-tint font-medium text-cobalt'
    : 'border-s-2 border-transparent text-ink-secondary hover:bg-surface-subtle hover:text-ink';

  return (
    <Link
      href={props.item.href}
      aria-current={props.active ? 'page' : undefined}
      className={`flex min-h-10 items-center justify-between rounded-e-md px-3 py-2 text-sm transition-colors ${activeStyle}`}
    >
      <span className="flex items-center gap-2.5 truncate">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        <span className="truncate">{props.item.label}</span>
      </span>
      {props.badge !== null ? (
        <bdi dir="ltr" className="tabular-telemetry rounded-full bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
          {props.badge}
        </bdi>
      ) : null}
    </Link>
  );
}

function sidebarNavCounts(state: AutopilotWorkspaceState): SidebarCounts {
  return {
    activeLoops: state.loops.filter((loop) => loop.isActive).length,
    openJobs: state.jobs.filter((job) => job.status !== 'applied' && job.status !== 'skipped').length,
    appliedTotal: state.applications.length,
  };
}

function SidebarUtilitiesSection({ pathname }: { pathname: string }): ReactElement {
  return (
    <div className="border-t border-border pt-3">
      <p id="sidebar-utilities-heading" className="mb-1.5 px-3 text-xs font-medium text-ink-tertiary">
        Utilities
      </p>
      <div role="group" aria-labelledby="sidebar-utilities-heading" className="flex flex-col gap-1">
        {UTILITY_NAV_LINKS.map((item) => (
          <SidebarNavRow key={item.href} item={item} active={isTabActive(pathname, item.href)} badge={null} />
        ))}
      </div>
    </div>
  );
}

function SidebarTopBlock(props: {
  pathname: string;
  counts: ReturnType<typeof sidebarNavCounts>;
}): ReactElement {
  return (
    <div>
      <Link href="/" className="mb-5 flex items-center px-2 py-1 text-ink">
        <BrandLogo variant="lockup" size="md" showDomain />
      </Link>
      <nav aria-label="Workspace navigation" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          {MAIN_NAV_TABS.map((item) => (
            <SidebarNavRow
              key={item.href}
              item={item}
              active={isTabActive(props.pathname, item.href)}
              badge={resolveTabBadge(item.href, props.counts)}
            />
          ))}
        </div>
        <SidebarUtilitiesSection pathname={props.pathname} />
      </nav>
    </div>
  );
}

export function AppSidebar(): ReactElement {
  const pathname = usePathname();
  const { state } = useAutopilot();
  const counts = sidebarNavCounts(state);

  return (
    <aside aria-label="Primary workspace navigation" className="hidden w-64 shrink-0 flex-col justify-between overflow-y-auto border-e border-border bg-surface p-4 md:sticky md:top-0 md:flex md:h-dvh md:pb-12 lg:sticky lg:top-0 lg:h-dvh">
      <SidebarTopBlock pathname={pathname} counts={counts} />
      <div className="border-t border-border pt-3">
        <Link href="/onboarding" className="flex min-h-9 items-center gap-2 rounded-md border border-border bg-surface-subtle px-3 py-2 text-xs font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink">
          <SlidersHorizontal className="size-3.5 text-cobalt" aria-hidden="true" />
          <span>Run Setup Wizard</span>
        </Link>
      </div>
    </aside>
  );
}

export function MobileBottomNav(): ReactElement {
  const pathname = usePathname();

  return (
    <nav aria-label="Mobile workspace navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-surface md:hidden">
      {MAIN_NAV_TABS.map((item) => {
        const Icon = item.icon;
        const active = isTabActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-center text-[11px] font-medium transition-colors ${active ? 'text-cobalt' : 'text-ink-secondary hover:text-ink'}`}
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            <span className="max-w-full truncate">{item.mobileLabel}</span>
          </Link>
        );
      })}
    </nav>
  );
}
