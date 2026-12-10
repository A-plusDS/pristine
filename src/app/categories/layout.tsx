import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Shop by Category',
  description:
    'Explore Pristine Fashion Closet categories: matching sets, shirts, polos & tees, trousers & shorts, outerwear, footwear, accessories, and underwear.',
};

export default function CategoriesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
