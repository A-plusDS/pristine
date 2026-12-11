'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { ScrollReveal } from '@/components/ScrollReveal';
import { StoreImage } from '@/components/StoreImage';
import { useStore } from '@/store/useStore';

export default function CategoriesIndexPage() {
  const { categories } = useStore();

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-container px-4 py-6 sm:px-6 sm:py-10 lg:px-10">
        <div className="border-b border-border-subtle pb-4 sm:pb-5">
          <h1 className="font-display text-2xl font-bold uppercase tracking-[0.06em] text-brand-charcoal sm:text-3xl">
            Shop by Category
          </h1>
          <p className="mt-1.5 text-xs text-ink-secondary sm:text-sm">
            Explore curated menswear categories at Pristine Fashion Closet.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:mt-8 sm:grid-cols-3 sm:gap-x-4 sm:gap-y-8 lg:grid-cols-4 lg:gap-x-6">
          {categories.map((cat, idx) => (
            <ScrollReveal key={cat.slug} bidirectional={false} delayMs={(idx % 4) * 60}>
              <Link
                href={`/categories/${cat.slug}`}
                className="group flex flex-col focus:outline-none"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-sm bg-[#F6F6F6]">
                  <StoreImage
                    src={cat.imageUrl}
                    alt={cat.name}
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2 border-b border-border-subtle/70 pb-2 transition-colors duration-200 group-hover:border-brand-terracotta sm:mt-3">
                  <h2 className="truncate font-display text-xs font-semibold uppercase tracking-[0.1em] text-brand-charcoal transition-colors group-hover:text-brand-terracotta sm:text-[13px]">
                    {cat.name}
                  </h2>
                  <ArrowUpRight
                    strokeWidth={1.7}
                    className="h-3.5 w-3.5 shrink-0 text-ink-muted transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand-terracotta"
                  />
                </div>
              </Link>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </div>
  );
}
