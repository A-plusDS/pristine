import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import { NavigationProgress } from '@/components/NavigationProgress';
import { StorefrontShell } from '@/components/StorefrontShell';
import { getStorefrontBootstrap } from '@/lib/catalog-service';
import { StoreProvider } from '@/store/useStore';
import './globals.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Pristine Fashion Closet — Contemporary Men’s Fashion | Since 2017',
  description:
    'Fashion too clean to be unseen. Discover contemporary men’s matching sets, shirts, trousers, outerwear, footwear, and accessories from Pristine Fashion Closet.',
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
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,400;0,500;0,600;1,400&family=Montserrat:wght@600;700&display=swap"
          rel="stylesheet"
        />
      </head>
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
