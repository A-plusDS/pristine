'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CatalogBrowser } from '@/components/CatalogBrowser';
import { useStore } from '@/store/useStore';
import { CategorySlug } from '@/types/commerce';

export default function CategoryPage() {
  const params = useParams<{ slug: string }>();
  const { categories } = useStore();
  const slug = params?.slug;
  const matched = categories.find((c) => c.slug === slug);

  if (!matched) {
    return (
      <div className="mx-auto max-w-container px-6 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-brand-charcoal">
          Category not found
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Explore all 8 official Pristine men&apos;s fashion categories in our shop.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex h-11 items-center rounded-sm bg-brand-terracotta px-6 text-xs font-semibold uppercase tracking-[0.1em] text-brand-porcelain"
        >
          Browse Shop
        </Link>
      </div>
    );
  }

  return <CatalogBrowser lockedCategory={matched.slug as CategorySlug} />;
}
