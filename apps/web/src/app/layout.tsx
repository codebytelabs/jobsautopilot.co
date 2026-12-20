import { DensityProvider } from '@ja/ui';
import type { Metadata } from 'next';
import { Hanken_Grotesk, IBM_Plex_Sans_Arabic, JetBrains_Mono, Source_Serif_4 } from 'next/font/google';
import type { ReactElement, ReactNode } from 'react';
import {
  DEFAULT_SITE_DESCRIPTION,
  DEFAULT_SITE_TITLE,
  SITE_URL,
} from '../lib/seo/site-metadata';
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
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_SITE_TITLE,
    template: '%s | JobsAutopilot',
  },
  description: DEFAULT_SITE_DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: {
    title: DEFAULT_SITE_TITLE,
    description: DEFAULT_SITE_DESCRIPTION,
    url: '/',
    siteName: 'JobsAutopilot',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: DEFAULT_SITE_TITLE,
    description: DEFAULT_SITE_DESCRIPTION,
  },
};

function resolveDocumentDirection(locale: string): 'rtl' | 'ltr' {
  return RTL_LOCALES.has(locale) ? 'rtl' : 'ltr';
}

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('ja_theme');if(t!=='dark'&&t!=='light'){var m=document.cookie.match(/(?:^|; )ja_theme=(dark|light)/);t=m?m[1]:'light';}document.documentElement.dataset.theme=t;var d=localStorage.getItem('ja_density');if(d==='calm'||d==='command'){document.documentElement.dataset.density=d;}}catch(e){}})();`;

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
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-canvas font-sans text-ink antialiased">
        <DensityProvider enableKeyboardToggle={false}>
          <ThemeDensitySync />
          {children}
        </DensityProvider>
      </body>
    </html>
  );
}
