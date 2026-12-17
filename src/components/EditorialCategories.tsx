'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { StoreImage } from '@/components/StoreImage';
import { useStore } from '@/store/useStore';
import { Category, CategorySlug } from '@/types/commerce';
import { ScrollReveal } from './ScrollReveal';

interface EditorialCategoriesProps {
  onSelectCategory?: (slug: CategorySlug) => void;
  activeCategory?: string;
  heading?: string;
  actionSlot?: React.ReactNode;
}

export function EditorialCategories({
  onSelectCategory,
  activeCategory,
  heading,
  actionSlot,
}: EditorialCategoriesProps) {
  const { categories } = useStore();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);

  const syncScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft < maxScroll - 8);
    setScrollProgress(maxScroll > 0 ? Math.min(1, Math.max(0, el.scrollLeft / maxScroll)) : 0);
  }, []);

  useEffect(() => {
    syncScrollState();
    window.addEventListener('resize', syncScrollState, { passive: true });
    return () => window.removeEventListener('resize', syncScrollState);
  }, [syncScrollState]);

  const scrollByCards = (direction: 'prev' | 'next') => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.72));
    el.scrollBy({
      left: direction === 'next' ? step : -step,
      behavior: 'smooth',
    });
  };

  const renderCard = (cat: Category) => {
    const isActive = activeCategory === cat.slug;

    const content = (
      <>
        <div
          className={`relative aspect-[4/4.6] w-full overflow-hidden rounded-sm bg-[#F6F6F6] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] sm:aspect-[4/5] ${
            isActive ? 'ring-2 ring-brand-terracotta ring-offset-2' : ''
          }`}
        >
          <StoreImage
            src={cat.imageUrl}
            alt={cat.name}
            sizes="(max-width: 640px) 46vw, (max-width: 1024px) 28vw, 24vw"
            className="object-cover object-top transition-transform duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.07]"
          />
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2 border-b border-transparent pb-1 transition-colors duration-300 group-hover:border-border-subtle sm:mt-3.5 sm:pb-1.5">
          <h3
            className={`truncate text-[11px] font-semibold uppercase tracking-[0.11em] transition-colors duration-300 sm:text-xs sm:tracking-[0.13em] ${
              isActive
                ? 'text-brand-terracotta'
                : 'text-brand-charcoal group-hover:text-brand-terracotta'
            }`}
          >
            {cat.name}
          </h3>
          <ArrowUpRight
            strokeWidth={1.6}
            className={`h-3.5 w-3.5 shrink-0 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isActive
                ? 'translate-x-0.5 -translate-y-0.5 text-brand-terracotta'
                : 'text-ink-muted group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-terracotta'
            }`}
          />
        </div>
      </>
    );

    if (onSelectCategory) {
      return (
        <button
          key={cat.slug}
          type="button"
          onClick={() => onSelectCategory(cat.slug)}
          className="group w-[46%] shrink-0 snap-start text-left focus:outline-none sm:w-[38%] md:w-[28%] lg:w-[23.5%]"
        >
          {content}
        </button>
      );
    }

    return (
      <Link
        key={cat.slug}
        href={`/categories/${cat.slug}`}
        className="group block w-[46%] shrink-0 snap-start sm:w-[38%] md:w-[28%] lg:w-[23.5%]"
      >
        {content}
      </Link>
    );
  };

  return (
    <div>
      {heading && (
        <ScrollReveal>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-3.5 sm:pb-4">
            <h2 className="font-display text-base font-semibold uppercase tracking-[0.12em] text-brand-charcoal sm:text-xl">
              {heading}
            </h2>
            <div className="flex items-center gap-4">
              {actionSlot}
              <div className="flex items-center gap-1.5" aria-label="Category carousel controls">
                <button
                  type="button"
                  onClick={() => scrollByCards('prev')}
                  disabled={!canScrollLeft}
                  aria-label="Scroll categories left"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-border-default bg-white text-brand-charcoal transition-colors duration-200 hover:border-brand-terracotta hover:text-brand-terracotta disabled:cursor-not-allowed disabled:opacity-35 sm:h-9 sm:w-9"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollByCards('next')}
                  disabled={!canScrollRight}
                  aria-label="Scroll categories right"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-border-default bg-white text-brand-charcoal transition-colors duration-200 hover:border-brand-terracotta hover:text-brand-terracotta disabled:cursor-not-allowed disabled:opacity-35 sm:h-9 sm:w-9"
                >
                  <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          </div>
        </ScrollReveal>
      )}

      <ScrollReveal delayMs={180} durationMs={1200}>
        <div
          ref={trackRef}
          onScroll={syncScrollState}
          className="no-scrollbar mt-5 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:mt-7 sm:gap-5 lg:gap-6"
        >
          {categories.map((cat) => renderCard(cat))}
        </div>

        <div className="mt-4">
          <div className="relative h-[1.5px] w-full overflow-hidden bg-border-subtle">
            <div
              className="absolute top-0 left-0 h-full bg-brand-terracotta transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ width: `${Math.max(18, Math.round(scrollProgress * 82 + 18))}%` }}
            />
          </div>
        </div>
      </ScrollReveal>
    </div>
  );
}
