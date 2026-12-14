import type { Metadata } from 'next';
import React from 'react';
import { HomeClient } from '@/components/HomeClient';
import { getStorefrontBootstrap } from '@/lib/catalog-service';

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '') ||
  'https://pristinefashioncloset.com';

export const metadata: Metadata = {
  title: 'Pristine Fashion Closet — Contemporary Men’s Fashion | Since 2017',
  description:
    'Shop tailored men’s matching sets, Cuban shirts, pleated trousers, overshirts, sneakers, and accessories in Lekki, Lagos with fast Lagos & nationwide delivery.',
  alternates: { canonical: '/' },
};

export default async function HomePage() {
  const storefront = await getStorefrontBootstrap();
  const s = storefront.storeSettings;
  const rawBoutiqueImg =
    s.storefrontContent?.boutique.imageUrl || '/images/visit-pristine-boutique.jpg';
  const boutiqueImageAbs = rawBoutiqueImg.startsWith('http')
    ? rawBoutiqueImg
    : `${siteUrl}${rawBoutiqueImg}`;

  const storeJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ClothingStore',
    name: 'Pristine Fashion Closet',
    url: siteUrl,
    foundingDate: '2017',
    telephone: `+${s.whatsappNumberRaw.replace(/^\+/, '')}`,
    email: s.supportEmail,
    sameAs: [s.instagramUrl].filter(Boolean),
    address: {
      '@type': 'PostalAddress',
      streetAddress: s.storeAddress,
      addressLocality: 'Lekki',
      addressRegion: 'Lagos',
      addressCountry: 'NG',
    },
    image: boutiqueImageAbs,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(storeJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <HomeClient />
    </>
  );
}
