import type { Metadata } from 'next';
import { Geist, IBM_Plex_Sans_Arabic, JetBrains_Mono, Newsreader } from 'next/font/google';
import type { ReactElement, ReactNode } from 'react';
import './globals.css';

const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-newsreader',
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
  title: 'JobsAutopilot — The Truth-First Career OS',
  description:
    'Aim sharp. Tailor truthfully. Apply in control. Grounded career ledger, deterministic scoring, and human-in-the-loop application workflows.',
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
    geist.variable,
    newsreader.variable,
    jetbrainsMono.variable,
    ibmPlexArabic.variable,
  ].join(' ');

  return (
    <html lang={locale} dir={dir} className={fontClasses}>
      <body className="min-h-dvh bg-canvas font-sans text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
