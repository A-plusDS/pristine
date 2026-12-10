import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Shop Men’s Collection',
  description:
    'Browse matching sets, Cuban shirts, pleated trousers, overshirts, footwear, and accessories at Pristine Fashion Closet.',
  alternates: { canonical: '/shop' },
};

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return children;
}
