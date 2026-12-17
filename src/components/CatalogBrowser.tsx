'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { PanelLeftClose, PanelLeftOpen, Search, SlidersHorizontal, X } from 'lucide-react';
import { formatNaira, useStore } from '@/store/useStore';
import { CategorySlug, CollectionSlug } from '@/types/commerce';
import { ProductCard } from './ProductCard';
import { ScrollReveal } from './ScrollReveal';

interface CatalogBrowserProps {
  lockedCategory?: CategorySlug;
  initialCategory?: string | null;
  initialCollection?: string | null;
  initialSubCategory?: string | null;
  initialBrand?: string | null;
  initialQuery?: string | null;
}

export function CatalogBrowser({
  lockedCategory,
  initialCategory,
  initialCollection,
  initialSubCategory,
  initialBrand,
  initialQuery,
}: CatalogBrowserProps) {
  const { publicProducts, activeStorefrontBrands, categories, collections } = useStore();

  const [selectedCategory, setSelectedCategory] = useState<string>(
    lockedCategory ?? initialCategory ?? 'all'
  );
  const [selectedSub, setSelectedSub] = useState<string>(initialSubCategory ?? 'all');
  const [selectedBrand, setSelectedBrand] = useState<string>(initialBrand ?? 'all');
  const [selectedCollection, setSelectedCollection] = useState<string>(initialCollection ?? 'all');
  const [selectedSize, setSelectedSize] = useState<string>('all');
  const [selectedColor, setSelectedColor] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery ?? '');
  const [maxPrice, setMaxPrice] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);

  useEffect(() => {
    setSelectedCategory(lockedCategory ?? initialCategory ?? 'all');
    setSelectedSub(initialSubCategory ?? 'all');
    setSelectedBrand(initialBrand ?? 'all');
    setSelectedCollection(initialCollection ?? 'all');
    if (initialQuery !== undefined) {
      setSearchQuery(initialQuery ?? '');
    }
  }, [lockedCategory, initialCategory, initialSubCategory, initialBrand, initialCollection, initialQuery]);

  const [desktopFiltersOpen, setDesktopFiltersOpen] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);
  const activeBrandObj = activeStorefrontBrands.find((b) => b.slug === selectedBrand);

  const allSizes = useMemo(() => {
    const set = new Set<string>();
    publicProducts.forEach((p) => {
      if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) return;
      p.variants.forEach((v) => set.add(v.size));
    });
    return Array.from(set);
  }, [publicProducts, selectedCategory]);

  const allColors = useMemo(() => {
    const map = new Map<string, string>();
    publicProducts.forEach((p) => {
      if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) return;
      p.variants.forEach((v) => map.set(v.colorName, v.colorHex));
    });
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [publicProducts, selectedCategory]);

  const filteredProducts = useMemo(() => {
    const list = publicProducts.filter((p) => {
      if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) return false;
      if (selectedSub !== 'all' && p.subCategory !== selectedSub) return false;
      if (selectedBrand !== 'all' && p.brandSlug !== selectedBrand) return false;
      if (
        selectedCollection !== 'all' &&
        !p.collections.includes(selectedCollection as CollectionSlug)
      ) {
        return false;
      }
      if (selectedSize !== 'all' && !p.variants.some((v) => v.size === selectedSize)) return false;
      if (selectedColor !== 'all' && !p.variants.some((v) => v.colorName === selectedColor)) {
        return false;
      }
      if (inStockOnly && !p.variants.some((v) => v.stockQuantity > 0)) return false;

      if (searchQuery.trim()) {
        const tokens = searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
        const searchable = [
          p.title,
          p.brandName,
          p.subCategory,
          p.tags.join(' '),
          p.variants.map((v) => `${v.colorName} ${v.size} ${v.sku}`).join(' '),
        ]
          .join(' ')
          .toLowerCase();
        if (!tokens.every((tok) => searchable.includes(tok))) return false;
      }

      if (maxPrice > 0) {
        if (p.priceState.mode !== 'VISIBLE') return false;
        if (p.priceState.effectivePrice > maxPrice) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  }, [
    publicProducts,
    selectedCategory,
    selectedSub,
    selectedBrand,
    selectedCollection,
    selectedSize,
    selectedColor,
    searchQuery,
    maxPrice,
    inStockOnly,
  ]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (!lockedCategory && selectedCategory !== 'all') count++;
    if (selectedSub !== 'all') count++;
    if (selectedBrand !== 'all') count++;
    if (selectedCollection !== 'all') count++;
    if (selectedSize !== 'all') count++;
    if (selectedColor !== 'all') count++;
    if (searchQuery.trim()) count++;
    if (maxPrice > 0) count++;
    if (inStockOnly) count++;
    return count;
  }, [
    lockedCategory,
    selectedCategory,
    selectedSub,
    selectedBrand,
    selectedCollection,
    selectedSize,
    selectedColor,
    searchQuery,
    maxPrice,
    inStockOnly,
  ]);

  const clearFilters = () => {
    if (!lockedCategory) setSelectedCategory('all');
    setSelectedSub('all');
    setSelectedBrand('all');
    setSelectedCollection('all');
    setSelectedSize('all');
    setSelectedColor('all');
    setSearchQuery('');
    setMaxPrice(0);
    setInStockOnly(false);
  };

  const hasActiveFilters = activeFilterCount > 0;

  const headingTitle = activeBrandObj
    ? activeCategoryObj
      ? `${activeBrandObj.name} · ${activeCategoryObj.name}`
      : activeBrandObj.name
    : activeCategoryObj
    ? activeCategoryObj.name
    : selectedCollection !== 'all'
    ? collections.find((c) => c.slug === selectedCollection)?.name ?? 'Shop All'
    : 'Shop All';

  const CompactFilterControls = () => (
    <div className="space-y-4 text-xs">
      {activeStorefrontBrands.length > 0 && (
        <div>
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            Brand
          </h3>
          <div className="mt-2 flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setSelectedBrand('all')}
              className={`border px-2 py-0.5 text-[11px] transition-colors ${
                selectedBrand === 'all'
                  ? 'border-brand-terracotta bg-brand-terracotta text-white'
                  : 'border-border-subtle bg-white text-ink-secondary hover:border-brand-charcoal'
              }`}
            >
              All Brands
            </button>
            {activeStorefrontBrands.map((brand) => {
              const active = selectedBrand === brand.slug;
              return (
                <button
                  key={brand.id}
                  type="button"
                  onClick={() => setSelectedBrand(active ? 'all' : brand.slug)}
                  className={`border px-2 py-0.5 text-[11px] transition-colors ${
                    active
                      ? 'border-brand-terracotta bg-brand-terracotta text-white'
                      : 'border-border-subtle bg-white text-ink-secondary hover:border-brand-charcoal'
                  }`}
                >
                  {brand.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!lockedCategory && (
        <div className="border-t border-border-subtle pt-4">
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            Category
          </h3>
          <div className="mt-2 space-y-0.5">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSelectedSub('all');
              }}
              className={`block w-full py-1 text-left text-[12px] transition-colors ${
                selectedCategory === 'all'
                  ? 'font-semibold text-brand-terracotta'
                  : 'text-ink-secondary hover:text-brand-charcoal'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setSelectedSub('all');
                }}
                className={`block w-full py-1 text-left text-[12px] transition-colors ${
                  selectedCategory === cat.slug
                    ? 'font-semibold text-brand-terracotta'
                    : 'text-ink-secondary hover:text-brand-charcoal'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {activeCategoryObj && activeCategoryObj.subCategories.length > 1 && (
        <div className="border-t border-border-subtle pt-4">
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            Style
          </h3>
          <div className="mt-2 flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => setSelectedSub('all')}
              className={`border px-2 py-0.5 text-[11px] transition-colors ${
                selectedSub === 'all'
                  ? 'border-brand-terracotta bg-brand-terracotta text-white'
                  : 'border-border-subtle bg-white text-ink-secondary hover:border-brand-charcoal'
              }`}
            >
              All
            </button>
            {activeCategoryObj.subCategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSub(sub)}
                className={`border px-2 py-0.5 text-[11px] transition-colors ${
                  selectedSub === sub
                    ? 'border-brand-terracotta bg-brand-terracotta text-white'
                    : 'border-border-subtle bg-white text-ink-secondary hover:border-brand-charcoal'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="border-t border-border-subtle pt-4">
        <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
          Collection
        </h3>
        <div className="mt-2 flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setSelectedCollection('all')}
            className={`border px-2 py-0.5 text-[11px] transition-colors ${
              selectedCollection === 'all'
                ? 'border-brand-charcoal bg-brand-charcoal text-white'
                : 'border-border-subtle bg-white text-ink-secondary hover:border-brand-charcoal'
            }`}
          >
            All
          </button>
          {collections.map((col) => (
            <button
              key={col.slug}
              type="button"
              onClick={() => setSelectedCollection(col.slug)}
              className={`border px-2 py-0.5 text-[11px] transition-colors ${
                selectedCollection === col.slug
                  ? 'border-brand-charcoal bg-brand-charcoal text-white'
                  : 'border-border-subtle bg-white text-ink-secondary hover:border-brand-charcoal'
              }`}
            >
              {col.name}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-border-subtle pt-4">
        <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
          Size
        </h3>
        <div className="mt-2 flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setSelectedSize('all')}
            className={`border px-2 py-1 text-[11px] transition-colors ${
              selectedSize === 'all'
                ? 'border-brand-terracotta bg-brand-terracotta text-white'
                : 'border-border-subtle bg-white text-brand-charcoal'
            }`}
          >
            Any
          </button>
          {allSizes.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setSelectedSize(sz)}
              className={`border px-2 py-1 text-[11px] transition-colors ${
                selectedSize === sz
                  ? 'border-brand-terracotta bg-brand-terracotta text-white'
                  : 'border-border-subtle bg-white text-brand-charcoal hover:border-brand-charcoal'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-border-subtle pt-4">
        <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
          Colour
        </h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {allColors.map((col) => {
            const active = selectedColor === col.name;
            return (
              <button
                key={col.name}
                type="button"
                onClick={() => setSelectedColor(active ? 'all' : col.name)}
                title={col.name}
                className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-[11px] transition-colors ${
                  active
                    ? 'border-brand-terracotta bg-surface-accent-subtle font-medium text-brand-charcoal'
                    : 'border-border-subtle bg-white text-ink-secondary hover:border-brand-charcoal'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full border border-black/20"
                  style={{ backgroundColor: col.hex }}
                />
                {col.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-border-subtle pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            Price
          </h3>
          <span className="text-[11px] font-semibold text-brand-burnt-orange tabular-nums">
            {maxPrice === 0 ? 'Any' : `≤ ${formatNaira(maxPrice)}`}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1">
          {[0, 25000, 45000, 65000].map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setMaxPrice(val)}
              className={`border py-1 text-[11px] tabular-nums transition-colors ${
                maxPrice === val
                  ? 'border-brand-terracotta bg-brand-terracotta text-white'
                  : 'border-border-subtle bg-white text-ink-secondary hover:border-brand-charcoal'
              }`}
            >
              {val === 0 ? 'All' : `≤ ${formatNaira(val)}`}
            </button>
          ))}
        </div>
        {maxPrice > 0 && (
          <p className="mt-1.5 text-[10px] leading-snug text-ink-muted">
            Excludes Price on Request items while active.
          </p>
        )}
      </div>

      <div className="border-t border-border-subtle pt-4">
        <label className="flex cursor-pointer items-center justify-between text-[12px] text-brand-charcoal">
          <span>In Stock Only</span>
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="h-3.5 w-3.5 accent-brand-terracotta"
          />
        </label>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearFilters}
          className="w-full border border-border-strong py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-charcoal transition-colors hover:border-brand-charcoal hover:bg-brand-charcoal hover:text-white"
        >
          Reset Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="bg-white">
      <div
        id="all-products"
        className="mx-auto max-w-container scroll-mt-24 px-4 py-5 sm:px-6 sm:py-8 lg:px-10"
      >
        <div className="flex flex-col gap-3 border-b border-border-subtle pb-4 sm:gap-4 sm:pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            {lockedCategory && (
              <nav aria-label="Breadcrumb" className="mb-1.5 text-xs text-ink-muted">
                <Link href="/" className="hover:text-brand-terracotta">
                  Home
                </Link>
                <span className="mx-2">/</span>
                <Link href="/shop" className="hover:text-brand-terracotta">
                  Shop All
                </Link>
                {activeCategoryObj && (
                  <>
                    <span className="mx-2">/</span>
                    <span className="font-medium text-brand-charcoal">
                      {activeCategoryObj.name}
                    </span>
                  </>
                )}
              </nav>
            )}
            <h1 className="font-display text-xl font-bold uppercase tracking-[0.06em] text-brand-charcoal sm:text-3xl">
              {headingTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search item, colour, or size..."
                aria-label="Search catalog by item, colour, or size"
                className="h-10 w-full rounded-md border border-border-default bg-white pl-8 pr-8 text-xs text-brand-charcoal placeholder:text-ink-muted focus:border-brand-terracotta focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-brand-charcoal"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setDesktopFiltersOpen((v) => !v)}
              aria-expanded={desktopFiltersOpen}
              className={`hidden h-10 items-center gap-2 rounded-md border px-4 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors lg:inline-flex ${
                desktopFiltersOpen
                  ? 'border-border-default bg-white text-brand-charcoal hover:border-brand-charcoal'
                  : 'border-brand-charcoal bg-brand-charcoal text-white hover:border-brand-terracotta hover:bg-brand-terracotta'
              }`}
            >
              {desktopFiltersOpen ? (
                <>
                  <PanelLeftClose className="h-3.5 w-3.5" />
                  Hide Filters
                </>
              ) : (
                <>
                  <PanelLeftOpen className="h-3.5 w-3.5" />
                  Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-md border border-border-default bg-white px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-charcoal hover:border-brand-charcoal lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </button>
          </div>
        </div>

        <div className="mt-3.5 space-y-2 lg:hidden">
          {!lockedCategory && (
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedSub('all');
                }}
                className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                  selectedCategory === 'all'
                    ? 'border-brand-charcoal bg-brand-charcoal text-white'
                    : 'border-border-subtle bg-white text-brand-charcoal'
                }`}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.slug);
                    setSelectedSub('all');
                  }}
                  className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                    selectedCategory === cat.slug
                      ? 'border-brand-charcoal bg-brand-charcoal text-white'
                      : 'border-border-subtle bg-white text-brand-charcoal'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}

          {activeStorefrontBrands.length > 0 && (
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                Brand:
              </span>
              <button
                type="button"
                onClick={() => setSelectedBrand('all')}
                className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                  selectedBrand === 'all'
                    ? 'border-brand-terracotta bg-brand-terracotta text-white'
                    : 'border-border-subtle bg-surface-warm/70 text-brand-charcoal'
                }`}
              >
                All
              </button>
              {activeStorefrontBrands.map((brand) => (
                <button
                  key={brand.id}
                  type="button"
                  onClick={() => setSelectedBrand(selectedBrand === brand.slug ? 'all' : brand.slug)}
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    selectedBrand === brand.slug
                      ? 'border-brand-terracotta bg-brand-terracotta text-white'
                      : 'border-border-subtle bg-surface-warm/70 text-brand-charcoal'
                  }`}
                >
                  {brand.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-5 flex items-start gap-8 sm:mt-7">
          {desktopFiltersOpen && (
            <aside className="hidden w-[220px] shrink-0 border-r border-border-subtle pr-6 lg:block">
              <div className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto pr-1">
                <div className="mb-4 flex items-center justify-between border-b border-border-subtle pb-2.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-charcoal">
                    Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDesktopFiltersOpen(false)}
                    aria-label="Collapse filters"
                    className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.1em] text-ink-muted hover:text-brand-charcoal"
                  >
                    Close <X className="h-3 w-3" />
                  </button>
                </div>
                <CompactFilterControls />
              </div>
            </aside>
          )}

          <div className="min-w-0 flex-1">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary sm:mb-5">
              <span>
                Showing <strong className="text-brand-charcoal">{filteredProducts.length}</strong>{' '}
                {filteredProducts.length === 1 ? 'piece' : 'pieces'}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-[11px] font-medium text-brand-burnt-orange underline underline-offset-4 hover:text-brand-terracotta"
                >
                  Clear all filters
                </button>
              )}
            </div>

            {filteredProducts.length === 0 ? (
              <div className="border border-border-subtle bg-[#FDFBF7] px-6 py-14 text-center">
                <p className="font-display text-lg font-semibold uppercase tracking-[0.06em] text-brand-charcoal">
                  No pieces match your selection
                </p>
                <p className="mt-2 text-xs text-ink-secondary">
                  Clear one or more filters to browse the full Pristine collection.
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-6 inline-flex h-11 items-center justify-center rounded-md bg-brand-terracotta px-7 text-[11px] font-semibold uppercase tracking-[0.14em] text-white hover:bg-brand-burnt-orange"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div
                className={`grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-8 lg:gap-x-6 lg:gap-y-10 ${
                  desktopFiltersOpen ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
                }`}
              >
                {filteredProducts.map((product, idx) => (
                  <ScrollReveal
                    key={product.id}
                    bidirectional={false}
                    delayMs={(idx % (desktopFiltersOpen ? 3 : 4)) * 120}
                    durationMs={1050}
                  >
                    <ProductCard product={product} />
                  </ScrollReveal>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/45 lg:hidden"
          role="dialog"
          aria-modal="true"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="animate-slide-in-right flex h-full w-[84%] max-w-xs flex-col bg-white shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
              <h2 className="font-display text-xs font-semibold uppercase tracking-[0.16em]">
                Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
              </h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="flex h-8 w-8 items-center justify-center text-brand-charcoal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <CompactFilterControls />
            </div>
            <div className="border-t border-border-subtle bg-white p-4">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="h-11 w-full rounded-md bg-brand-terracotta text-[11px] font-semibold uppercase tracking-[0.14em] text-white hover:bg-brand-burnt-orange"
              >
                Show {filteredProducts.length} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
