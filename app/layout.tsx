import type { Metadata, Viewport } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import 'katex/dist/katex.min.css';
import './globals.css';
import { ReaderProvider } from '@/components/providers/ReaderProvider';
import { AppTopBar } from '@/components/organisms/AppTopBar';
import { MobileBottomBar } from '@/components/organisms/MobileBottomBar';
import { SeoFooter } from '@/components/organisms/SeoFooter';
import { absoluteUrl, getSiteOriginUrl } from '@/lib/seo/siteUrl';

const fontDisplay = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const fontSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

const fontMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFFFF' },
    { media: '(prefers-color-scheme: dark)', color: '#0B1120' },
  ],
};

const googleSiteVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: getSiteOriginUrl(),
  title: {
    default: 'MegaRead — Interactive Digital Textbooks',
    template: '%s | MegaRead',
  },
  description:
    'Mobile-first interactive digital textbook library with server-rendered KaTeX math, offline study packs, and summative mastery exams.',
  applicationName: 'MegaRead',
  alternates: {
    canonical: './',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: absoluteUrl('/'),
    siteName: 'MegaRead',
    title: 'MegaRead — Interactive Digital Textbooks',
    description:
      'Mobile-first interactive digital textbook library with server-rendered KaTeX math, offline study packs, and summative mastery exams.',
    images: [
      {
        url: '/api/og/site',
        width: 1200,
        height: 630,
        alt: 'MegaRead — Interactive Digital Textbooks',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MegaRead — Interactive Digital Textbooks',
    description:
      'Mobile-first interactive digital textbook library with server-rendered KaTeX math, offline study packs, and summative mastery exams.',
    images: ['/api/og/site'],
  },
  ...(googleSiteVerification
    ? {
        verification: {
          google: googleSiteVerification,
        },
      }
    : {}),
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('mr:theme');if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.setAttribute('data-mr-theme',t);if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fontDisplay.variable} ${fontSans.variable} ${fontMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-[100svh] flex-col font-sans antialiased">
        <a href="#main-content" className="mr-skip-link">
          Skip to main content
        </a>
        <ReaderProvider>
          <AppTopBar />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SeoFooter />
          <MobileBottomBar />
        </ReaderProvider>
      </body>
    </html>
  );
}
