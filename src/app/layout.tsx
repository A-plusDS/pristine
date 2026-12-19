import type { Metadata } from 'next';
import { Inter, Montserrat } from 'next/font/google';
import React, { Suspense } from 'react';
import { NavigationProgress } from '@/components/NavigationProgress';
import { StorefrontShell } from '@/components/StorefrontShell';
import { getStorefrontBootstrap } from '@/lib/catalog-service';
import { StoreProvider } from '@/store/useStore';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
  variable: '--font-inter',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['600', '700'],
  display: 'swap',
  variable: '--font-montserrat',
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '') ||
  'https://pristinefashioncloset.com';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Pristine Fashion Closet — Contemporary Men’s Fashion | Since 2017',
    template: '%s | Pristine Fashion Closet',
  },
  description:
    'Fashion too clean to be unseen. Discover contemporary men’s matching sets, Cuban shirts, pleated trousers, outerwear, footwear, and accessories in Lekki, Lagos & nationwide.',
  keywords: [
    'Pristine Fashion Closet',
    'Menswear Lagos',
    'Luxury menswear Lekki',
    'Contemporary men clothing Nigeria',
    'Matching sets men Lagos',
    'Men shirts trousers sneakers Nigeria',
  ],
  openGraph: {
    type: 'website',
    locale: 'en_NG',
    siteName: 'Pristine Fashion Closet',
    title: 'Pristine Fashion Closet — Contemporary Men’s Fashion',
    description:
      'Clean, contemporary men’s fashion curated in Lekki, Lagos with fast Lagos & nationwide delivery.',
    images: [
      {
        url: '/images/og-pristine-preview.jpg',
        width: 1200,
        height: 630,
        type: 'image/jpeg',
        alt: 'Navy suede loafers displayed with the Pristine Fashion Closet packaging bag',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Pristine Fashion Closet — Contemporary Men’s Fashion',
    description:
      'Clean, contemporary men’s fashion curated in Lekki, Lagos with fast Lagos & nationwide delivery.',
    images: ['/images/og-pristine-preview.jpg'],
  },
  icons: {
    icon: '/brand/pristine-favicon.svg',
    shortcut: '/brand/pristine-favicon.svg',
    apple: '/brand/pristine-app-icon-terracotta.svg',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialStorefront = await getStorefrontBootstrap();

  return (
    <html lang="en" className={`${inter.variable} ${montserrat.variable}`}>
      <body className="min-h-screen bg-brand-porcelain font-sans text-brand-charcoal antialiased">
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        <StoreProvider initialStorefront={initialStorefront}>
          <StorefrontShell>{children}</StorefrontShell>
        </StoreProvider>
      </body>
    </html>
  );
}
