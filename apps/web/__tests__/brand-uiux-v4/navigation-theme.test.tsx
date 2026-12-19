// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import MarketingLayout from '../../src/app/(marketing)/layout';
import { AppSidebar, MobileBottomNav } from '../../src/components/shell/app-sidebar';
import { AppTopbar } from '../../src/components/shell/app-topbar';
import { ThemeToggle } from '../../src/components/shell/theme-toggle';
import { WorkspaceGuideBubble } from '../../src/components/shell/workspace-guide-bubble';
import { AutopilotProvider } from '../../src/lib/autopilot/autopilot-provider';

let mockPathname = '/studio';
const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  usePathname: (): string => mockPathname,
  useRouter: (): { push: typeof pushMock } => ({ push: pushMock }),
}));

function stubWorkspaceFetch(): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      json: async () => ({ ok: true, persistence: 'demo' }),
    })),
  );
}

describe('v4 Navigation IA, Brand Chrome, Density & Theme Persistence', () => {
  beforeEach(() => {
    mockPathname = '/studio';
    pushMock.mockReset();
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-density');
    document.cookie = 'ja_theme=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    document.cookie = 'ja_density=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    stubWorkspaceFetch();
  });

  it('renders MarketingLayout with BrandLogo navbar, Platform & Standards footer, cobalt Start CTA, and zero Free Tools stubs', () => {
    render(
      <MarketingLayout>
        <section>Marketing Content</section>
      </MarketingLayout>,
    );

    const header = screen.getByRole('banner');
    expect(header.querySelector('svg[viewBox="0 0 100 100"]')).not.toBeNull();
    expect(within(header).queryByRole('link', { name: /Free Tools/i })).toBeNull();

    const startCta = within(header).getByRole('link', { name: 'Start Free' });
    expect(startCta).toHaveAttribute('href', '/onboarding');
    expect(startCta).toHaveClass('bg-cobalt-btn', 'text-ink-on-cobalt');
    expect(within(header).getByRole('link', { name: 'Compare' })).toHaveAttribute('href', '/compare/aiapply');

    const footer = screen.getByRole('contentinfo');
    expect(footer.querySelector('svg[viewBox="0 0 100 100"]')).not.toBeNull();
    expect(within(footer).queryByRole('link', { name: /Free Utilities/i })).toBeNull();
    expect(within(footer).getByRole('link', { name: 'Global CV Standards' })).toHaveAttribute('href', '/#cv-standards');
  });

  it('renders AppSidebar and MobileBottomNav with Studio (/studio) at slot 1, BrandLogo, and utilities', () => {
    mockPathname = '/studio';
    render(
      <AutopilotProvider>
        <AppSidebar />
        <MobileBottomNav />
      </AutopilotProvider>,
    );

    const sidebar = screen.getByRole('complementary', { name: 'Primary workspace navigation' });
    expect(sidebar.querySelector('svg[viewBox="0 0 100 100"]')).not.toBeNull();

    const workspaceNav = within(sidebar).getByRole('navigation', { name: 'Workspace navigation' });
    const workspaceLinks = within(workspaceNav).getAllByRole('link');
    expect(workspaceLinks[0]).toHaveAttribute('href', '/studio');
    expect(workspaceLinks[0]).toHaveTextContent('Studio');
    expect(workspaceLinks[0]).toHaveAttribute('aria-current', 'page');

    const utilitiesGroup = within(sidebar).getByRole('group', { name: 'Utilities' });
    expect(within(utilitiesGroup).getByRole('link', { name: 'Offers' })).toHaveAttribute('href', '/offers');
    expect(within(utilitiesGroup).getByRole('link', { name: 'Referrals' })).toHaveAttribute('href', '/referrals');
    expect(within(utilitiesGroup).queryByRole('link', { name: /Free Tools/i })).toBeNull();
    expect(within(utilitiesGroup).getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings');

    const mobileNav = screen.getByRole('navigation', { name: 'Mobile workspace navigation' });
    const mobileLinks = within(mobileNav).getAllByRole('link');
    expect(mobileLinks).toHaveLength(5);
    expect(mobileLinks[0]).toHaveAttribute('href', '/studio');
    expect(mobileLinks[0]).toHaveTextContent('Studio');
    expect(mobileLinks[0]).toHaveAttribute('aria-current', 'page');
  });

  it('renders AppTopbar without duplicate Open Studio CTA, with Search / Jump, and toggles Density', () => {
    render(
      <AutopilotProvider>
        <AppTopbar />
      </AutopilotProvider>,
    );

    expect(screen.queryByText(/Open Studio/i)).toBeNull();
    expect(screen.getByRole('button', { name: /Search \/ Jump/i })).toBeInTheDocument();

    const calmBtn = screen.getByRole('button', { name: /Calm density/i });
    expect(calmBtn).toHaveTextContent('Calm');
    expect(document.documentElement.dataset.density).toBe('calm');

    fireEvent.click(calmBtn);
    const commandBtn = screen.getByRole('button', { name: /Command density/i });
    expect(commandBtn).toHaveTextContent('Command');
    expect(document.documentElement.dataset.density).toBe('command');
    expect(window.localStorage.getItem('ja_density')).toBe('command');

    fireEvent.click(commandBtn);
    expect(document.documentElement.dataset.density).toBe('calm');
    expect(window.localStorage.getItem('ja_density')).toBe('calm');
  });

  it('toggles ThemeToggle between light and dark and persists ja_theme in localStorage', () => {
    render(<ThemeToggle />);

    expect(document.documentElement.dataset.theme).toBe('light');
    const toDarkBtn = screen.getByRole('button', { name: /Switch to dark mode/i });
    fireEvent.click(toDarkBtn);

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem('ja_theme')).toBe('dark');

    const toLightBtn = screen.getByRole('button', { name: /Switch to light mode/i });
    fireEvent.click(toLightBtn);

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem('ja_theme')).toBe('light');
  });

  it('shows skippable bottom-left WorkspaceGuideBubble on blank workspace and hides it on Skip', async () => {
    render(
      <AutopilotProvider>
        <WorkspaceGuideBubble />
      </AutopilotProvider>,
    );

    const guide = await screen.findByRole('complementary', { name: /Quick start guide/i });
    expect(within(guide).getByText(/1\. Start with your real Base CV/i)).toBeInTheDocument();

    fireEvent.click(within(guide).getByRole('button', { name: /^Next$/i }));
    expect(within(guide).getByText(/2\. Match boards or paste any job URL/i)).toBeInTheDocument();

    fireEvent.click(within(guide).getByRole('button', { name: /^Skip$/i }));
    expect(screen.queryByRole('complementary', { name: /Quick start guide/i })).toBeNull();
  });

  it('keeps local /offers accessible without sign-in redirect while protecting /api/v1 and /org', async () => {
    const { requiresAuth } = await import('../../src/lib/auth/request-guard');
    expect(requiresAuth('/offers')).toBe(false);
    expect(requiresAuth('/studio')).toBe(false);
    expect(requiresAuth('/api/v1/preferences')).toBe(true);
    expect(requiresAuth('/org/acme')).toBe(true);
  });
});
