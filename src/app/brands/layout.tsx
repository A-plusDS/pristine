import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Curated Brands',
  description:
    'Discover the designer and contemporary menswear brands curated at Pristine Fashion Closet in Lekki, Lagos.',
  alternates: { canonical: '/brands' },
};

export default function BrandsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
