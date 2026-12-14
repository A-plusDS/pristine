'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { ScrollReveal } from '@/components/ScrollReveal';
import { StoreImage } from '@/components/StoreImage';
import { useStore } from '@/store/useStore';
import { PublicProduct } from '@/types/commerce';

const CLOTHING_FIRST_PATTERNS = [
  'prod-shirt-cuban',
  'prod-polo-stack',
  'prod-footwear-sneakers',
  'prod-accessories-flatlay',
  'prod-underwear-pack',
  'prod-flatlay-outfit',
  'hero-mobile-bag-campaign',
  'promo-wardrobe-banner',
  'prod-trousers-charcoal',
];

function selectBrandProductImage(products: PublicProduct[]): { url: string; alt: string } | null {
  const allImages = products.flatMap((p) => p.images).filter((img) => Boolean(img?.url));
  if (allImages.length === 0) return null;

  const clothingFirst = allImages.find((img) =>
    CLOTHING_FIRST_PATTERNS.some((pattern) => img.url.includes(pattern))
  );
  if (clothingFirst) return { url: clothingFirst.url, alt: clothingFirst.alt };

  const primary = allImages.find((img) => img.isPrimary) ?? allImages[0];
  return { url: primary.url, alt: primary.alt };
}

export default function BrandsPage() {
  const { brands, activeStorefrontBrands, publicProducts } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(20);

  const visibleBrands =
    activeStorefrontBrands.length > 0
      ? activeStorefrontBrands
      : brands.filter((b) => b.isActive).sort((a, b) => a.name.localeCompare(b.name));

  const brandCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleBrands
      .filter((brand) => (!q ? true : brand.name.toLowerCase().includes(q)))
      .map((brand) => {
        const brandProducts = publicProducts.filter((p) => p.brandId === brand.id);
        const image = selectBrandProductImage(brandProducts);
        return {
          brand,
          productCount: brandProducts.length,
          image,
        };
      });
  }, [visibleBrands, publicProducts, searchQuery]);

  const displayedCards = brandCards.slice(0, visibleCount);
  const hasMore = brandCards.length > visibleCount;

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-container px-4 py-6 sm:px-6 sm:py-10 lg:px-10">
        <div className="flex flex-col gap-4 border-b border-border-subtle pb-5 sm:flex-row sm:items-end sm:justify-between sm:pb-6">
          <div>
            <h1 className="font-display text-2xl font-bold uppercase tracking-[0.06em] text-brand-charcoal sm:text-3xl">
              Shop by Brand
            </h1>
            <p className="mt-1.5 text-xs text-ink-secondary sm:text-sm">
              Explore the labels and collections available at Pristine.
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search brands (e.g. Casablanca, Gucci, Dior...)"
              aria-label="Search brands"
              className="h-11 w-full rounded-md border border-border-default bg-[#FDFBF7] pl-10 pr-9 text-sm text-brand-charcoal placeholder:text-ink-muted focus:border-brand-terracotta focus:bg-white focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear brand search"
                className="absolute top-1/2 right-2.5 flex h-6 w-6 -translate-y-1/2 items-center justify-center text-ink-muted hover:text-brand-charcoal"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {brandCards.length === 0 ? (
          <div className="mt-8 border border-border-subtle bg-[#FDFBF7] px-6 py-14 text-center">
            <p className="font-display text-base font-semibold uppercase tracking-[0.06em] text-brand-charcoal">
              No brands matched &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="mt-1.5 text-xs text-ink-secondary">
              Clear your search to browse all available labels at Pristine.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-5 inline-flex h-10 items-center justify-center rounded-md bg-brand-terracotta px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-white hover:bg-brand-burnt-orange"
            >
              Show All Brands
            </button>
          </div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:mt-8 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-8 lg:grid-cols-4 lg:gap-x-6 xl:grid-cols-5">
              {displayedCards.map(({ brand, productCount, image }, idx) => (
                <ScrollReveal key={brand.id} bidirectional={false} delayMs={(idx % 5) * 55}>
                  <Link
                    href={`/shop?brand=${brand.slug}`}
                    className="group flex flex-col focus:outline-none"
                  >
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-sm border border-border-subtle/70 bg-[#FDFBF7]">
                    {image ? (
                      <StoreImage
                        src={image.url}
                        alt={`${brand.name} at Pristine Fashion Closet — ${image.alt}`}
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                        className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    ) : brand.logoUrl ? (
                      <StoreImage
                        src={brand.logoUrl}
                        alt={`${brand.name} at Pristine Fashion Closet`}
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                        className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-[#FDFBF7] px-4 text-center">
                        <span className="font-display text-3xl font-bold uppercase tracking-[0.08em] text-brand-charcoal/20">
                          {brand.name.slice(0, 2)}
                        </span>
                        <span className="mt-2 text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                          Pristine Edit
                        </span>
                      </div>
                    )}
                    {brand.logoUrl && image && (
                      <div className="absolute top-2 left-2 flex h-7 w-7 items-center justify-center overflow-hidden rounded-sm border border-border-subtle bg-white/95 p-1 shadow-xs">
                        <StoreImage
                          src={brand.logoUrl}
                          alt=""
                          fill={false}
                          width={24}
                          height={24}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                    )}
                  </div>

                  <div className="mt-2.5 flex items-start justify-between gap-2 border-b border-border-subtle/70 pb-2.5 transition-colors duration-200 group-hover:border-brand-terracotta sm:mt-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-[13px] font-semibold uppercase tracking-[0.08em] text-brand-charcoal transition-colors duration-200 group-hover:text-brand-terracotta sm:text-sm">
                        {brand.name}
                      </h2>
                      <p className="mt-0.5 text-[11px] font-medium text-brand-burnt-orange">
                        Explore Collection
                        <span className="ml-1 text-ink-muted tabular-nums">({productCount})</span>
                      </p>
                    </div>
                    <ArrowUpRight
                      strokeWidth={1.75}
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-terracotta"
                    />
                  </div>
                  </Link>
                </ScrollReveal>
              ))}
            </div>

            {hasMore && (
              <div className="mt-10 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 20)}
                  className="inline-flex h-11 items-center justify-center rounded-md border border-brand-charcoal px-8 text-xs font-semibold uppercase tracking-[0.16em] text-brand-charcoal transition-colors hover:bg-brand-charcoal hover:text-white"
                >
                  Load More Brands ({brandCards.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
