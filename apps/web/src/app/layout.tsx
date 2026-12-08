import { DensityProvider } from '@ja/ui';
import type { Metadata } from 'next';
import { Hanken_Grotesk, IBM_Plex_Sans_Arabic, JetBrains_Mono, Source_Serif_4 } from 'next/font/google';
import type { ReactElement, ReactNode } from 'react';
import { ThemeDensitySync } from '../lib/theme/theme-density-script';
import './globals.css';

const hankenGrotesk = Hanken_Grotesk({
  subsets: ['latin'],
  variable: '--font-hanken',
});

const sourceSerif = Source_Serif_4({
  subsets: ['latin'],
  variable: '--font-source-serif',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-plex-arabic',
});

const RTL_LOCALES = new Set(['ar', 'ar-AE', 'ar-SA']);

export const metadata: Metadata = {
  title: 'JobsAutopilot — Put Your Global Job Hunt on Autopilot',
  description:
    'Upload your CV once, spin up parallel Role Loops across global regions, dynamically re-stitch your real experience for every role, and auto-apply 24/7 with full transparency.',
};

function resolveDocumentDirection(locale: string): 'rtl' | 'ltr' {
  return RTL_LOCALES.has(locale) ? 'rtl' : 'ltr';
}

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>): ReactElement {
  const locale = process.env.NEXT_PUBLIC_DEFAULT_LOCALE ?? 'en';
  const dir = resolveDocumentDirection(locale);
  const fontClasses = [
    hankenGrotesk.variable,
    sourceSerif.variable,
    jetbrainsMono.variable,
    ibmPlexArabic.variable,
  ].join(' ');

  return (
    <html
      lang={locale}
      dir={dir}
      data-theme="light"
      data-density="calm"
      suppressHydrationWarning
      className={fontClasses}
    >
      <body className="min-h-dvh bg-canvas font-sans text-ink antialiased">
        <DensityProvider enableKeyboardToggle={false}>
          <ThemeDensitySync />
          {children}
        </DensityProvider>
      </body>
    </html>
  );
}
