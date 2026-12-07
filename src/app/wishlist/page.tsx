'use client';

import React from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { useStore } from '@/store/useStore';

export default function WishlistPage() {
  const { publicProducts, wishlist } = useStore();
  const savedProducts = publicProducts.filter((p) => wishlist.includes(p.id));

  return (
    <div className="mx-auto max-w-container px-4 py-10 sm:px-6 lg:px-10">
      <div className="border-b border-border-subtle pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-burnt-orange">
          Saved Items
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-brand-charcoal">
          Your Wishlist ({savedProducts.length})
        </h1>
      </div>

      {savedProducts.length === 0 ? (
        <div className="my-12 rounded-lg border border-border-subtle bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-surface-warm">
            <Heart className="h-6 w-6 text-ink-muted" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold text-brand-charcoal">
            No saved items yet
          </h2>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Tap the heart icon on any Pristine piece to keep track of favourites.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex h-11 items-center rounded-sm bg-brand-terracotta px-6 text-xs font-semibold uppercase tracking-[0.12em] text-brand-porcelain hover:bg-brand-burnt-orange"
          >
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 lg:gap-x-6">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
