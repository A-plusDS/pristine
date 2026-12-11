'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Search, X } from 'lucide-react';
import { StoreImage } from '@/components/StoreImage';
import { formatNaira, useStore } from '@/store/useStore';

export function SearchModal() {
  const { isSearchOpen, setSearchOpen, publicProducts, activeStorefrontBrands, categories } =
    useStore();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return publicProducts.slice(0, 6);
    return publicProducts.filter((p) => {
      const cat = categories.find((c) => c.slug === p.categorySlug)?.name ?? '';
      const colors = p.variants.map((v) => v.colorName).join(' ');
      const tags = (p.tags ?? []).join(' ');
      const haystack =
        `${p.brandName} ${p.title} ${cat} ${p.subCategory} ${tags} ${p.description} ${colors}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [query, publicProducts, categories]);

  if (!isSearchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-brand-charcoal/50 p-3 pt-6 backdrop-blur-[2px] sm:p-4 sm:pt-20"
      role="dialog"
      aria-modal="true"
      aria-label="Search Pristine Catalog"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="animate-fade-up w-full max-w-2xl overflow-hidden rounded-lg border border-border-subtle bg-white shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-3.5 sm:px-5 sm:py-4">
          <Search className="h-5 w-5 shrink-0 text-ink-muted" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, brands or styles..."
            className="w-full bg-transparent text-sm text-brand-charcoal placeholder:text-ink-muted focus:outline-none sm:text-base"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-[11px] font-medium text-ink-muted hover:text-brand-charcoal"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-ink-secondary hover:bg-surface-warm"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-4 sm:p-5">
          {activeStorefrontBrands.length > 0 && (
            <div className="mb-5">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                Browse by Brand
              </p>
              <div className="flex flex-wrap gap-1.5">
                {activeStorefrontBrands.map((brand) => {
                  const isActiveQuery = query.trim().toLowerCase() === brand.name.toLowerCase();
                  return (
                    <button
                      key={brand.id}
                      type="button"
                      onClick={() => setQuery(isActiveQuery ? '' : brand.name)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        isActiveQuery
                          ? 'border-brand-terracotta bg-brand-terracotta text-white'
                          : 'border-border-subtle bg-surface-warm/70 text-brand-charcoal hover:border-brand-terracotta'
                      }`}
                    >
                      {brand.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            {query.trim() ? `Matching Pieces (${results.length})` : 'Popular in Pristine'}
          </p>

          {results.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-brand-charcoal">
                No products matched &ldquo;{query}&rdquo;.
              </p>
              <p className="mt-1 text-xs text-ink-secondary">
                Try searching by brand (e.g. Casablanca, Dior, Lacoste) or item (shirt, trousers, sneakers).
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
              {results.map((product) => {
                const img = product.images[0]?.url;
                return (
                  <Link
                    key={product.id}
                    href={`/product/${product.slug}`}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center gap-3 rounded-md border border-border-subtle bg-white p-2.5 transition-colors hover:border-brand-terracotta"
                  >
                    <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xs bg-surface-warm">
                      {img && (
                        <StoreImage
                          src={img}
                          alt={product.title}
                          sizes="56px"
                          className="object-cover object-top"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-terracotta">
                        {product.brandName}
                      </p>
                      <p className="truncate text-sm font-medium text-brand-charcoal">
                        {product.title}
                      </p>
                      <p className="text-[11px] text-ink-muted">{product.subCategory}</p>
                      {product.priceState.mode === 'VISIBLE' ? (
                        <p className="mt-0.5 text-sm font-semibold text-brand-charcoal tabular-nums">
                          {formatNaira(product.priceState.effectivePrice)}
                        </p>
                      ) : (
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-brand-burnt-orange">
                          <MessageCircle className="h-3 w-3" /> Price on Request
                        </p>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
