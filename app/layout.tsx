import type { Metadata, Viewport } from 'next';
import { Navbar } from '@/components/shared/navbar';
import { Footer } from '@/components/shared/footer';
import { MobileBottomNav } from '@/components/shared/mobile-bottom-nav';
import { OfflineIndicator } from '@/components/pwa/offline-indicator';
import { SmartPWAInstallBanner } from '@/components/pwa/pwa-install-button';
import { PWARuntimeManager } from '@/components/pwa/pwa-runtime-manager';
import { LocaleSyncToaster } from '@/components/providers/locale-sync';
import { SmoothScrollProvider } from '@/components/shared/smooth-scroll-provider';
import { PageTransition } from '@/components/shared/page-transition';
import { FirebaseAuthSync } from '@/components/providers/firebase-auth-sync';
import { ProfileCompletionGate } from '@/components/providers/profile-completion-gate';
import { VisitorBeacon } from '@/components/analytics/visitor-beacon';
import { getRootJsonLd, safeJsonLdStringify } from '@/lib/seo/json-ld';
import './globals.css';

const getValidBaseUrl = () => {
  const envUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (envUrl) {
    try {
      return new URL(envUrl).toString();
    } catch {
      // ignore invalid URL and fallback
    }
  }
  return 'https://seftlab.com';
};

const baseUrl = getValidBaseUrl();

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAFBFC' },
    { media: '(prefers-color-scheme: dark)', color: '#070D1F' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  applicationName: 'SEFT Lab',
  title: {
    default: 'SEFT Lab - الرئيسية',
    template: 'SEFT Lab - %s',
  },
  description:
    'SEFT Lab مبادرة تطوعية مجانية للتطبيق العملي في المحاسبة والتسويق والإدارة وبايثون لبناء بروفايل أعمال حقيقي للطلبة والخريجين. ابدأ التدريب مجاناً الآن.',
  keywords: [
    'SEFT Lab',
    'seftlab.com',
    'Skills Experience Future Training',
    'مبادرة تطوعية',
    'جائزة الحسين بن عبدالله الثاني للعمل التطوعي',
    'حسن عبدالرحمن العرجان',
    'مختبر المحاسبة المالية',
    'التدريب العملي المجاني للطلبة',
    'بروفايل الأعمال العملي',
  ],
  authors: [{ name: 'حسن عبدالرحمن العرجان', url: `${baseUrl}/about` }],
  creator: 'حسن عبدالرحمن العرجان — مؤسس مبادرة SEFT Lab التطوعية',
  publisher: 'SEFT Lab',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'SEFT Lab',
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-64.png', sizes: '64x64', type: 'image/png' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: [{ url: '/favicon-32.png', type: 'image/png' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  alternates: {
    canonical: '/',
    languages: {
      ar: '/',
      'ar-JO': '/',
    },
  },
  openGraph: {
    title: 'SEFT Lab - الرئيسية',
    description:
      'SEFT Lab مبادرة تطوعية مجانية للتطبيق العملي في المحاسبة والتسويق والإدارة وبايثون لبناء بروفايل أعمال حقيقي للطلبة والخريجين. ابدأ التدريب مجاناً الآن.',
    url: baseUrl,
    siteName: 'SEFT Lab',
    type: 'website',
    locale: 'ar_JO',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SEFT Lab - الرئيسية',
    description:
      'SEFT Lab مبادرة تطوعية مجانية للتطبيق العملي في المحاسبة والتسويق والإدارة وبايثون لبناء بروفايل أعمال حقيقي للطلبة والخريجين. ابدأ التدريب مجاناً الآن.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const rootJsonLd = getRootJsonLd();

  return (
    <html
      lang="ar"
      dir="rtl"
      suppressHydrationWarning
    >
      <head suppressHydrationWarning>
        <script
          id="seftlab-locale-init"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html:
              "try{var l=localStorage.getItem('seftlab_lang');if(!l){var m=document.cookie.match(/(?:^|;\\s*)seftlab_lang=(en|ar)/);if(m)l=m[1];}if(l==='en'){document.documentElement.lang='en';document.documentElement.dir='ltr';}}catch(e){}",
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Tajawal:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className="min-h-dvh flex flex-col bg-[#FAFBFC] text-[#0A1630] antialiased transition-colors dark:bg-[#070D1F] dark:text-[#FAFBFC]"
        suppressHydrationWarning
      >
        <script
          id="schema-jsonld-root"
          type="application/ld+json"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(rootJsonLd) }}
        />
        <FirebaseAuthSync />
        <ProfileCompletionGate />
        <PWARuntimeManager />
        <SmoothScrollProvider>
          <OfflineIndicator />
          <Navbar />
          <main className="flex min-h-0 flex-1 flex-col">
            <PageTransition>{children}</PageTransition>
          </main>
          <Footer />
          <MobileBottomNav />
          <SmartPWAInstallBanner />
        </SmoothScrollProvider>
        <LocaleSyncToaster />
        <VisitorBeacon />
      </body>
    </html>
  );
}
