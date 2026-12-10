import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ScrollReveal } from '@/components/ScrollReveal';
import { StoreImage } from '@/components/StoreImage';

export const metadata: Metadata = {
  title: 'About Pristine Fashion Closet — Since 2017',
  description:
    'Discover the story behind Pristine Fashion Closet — curated contemporary menswear in Lekki, Lagos since 2017.',
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-container overflow-x-clip px-4 py-12 sm:px-6 lg:px-10">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        <ScrollReveal direction="left" className="lg:col-span-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brand-burnt-orange">
            Our Story · Since 2017
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.02em] text-brand-charcoal sm:text-4xl">
            Clean. Contemporary. Confident. Refined.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-ink-secondary">
            Founded in 2017, <strong>Pristine Fashion Closet</strong> was built around a simple
            conviction: great menswear should feel effortless, clean, and unmistakably sharp without
            ever feeling overdecorated or intimidating.
          </p>
          <p className="mt-3 text-base leading-relaxed text-ink-secondary">
            From tailored linen matching sets and crisp Cuban shirts to structured overshirts,
            pleated trousers, footwear, and daily essentials, every piece in the Pristine collection
            is curated for modern men who value fit, fabric, and clarity.
          </p>

          <div className="mt-7 border-t border-border-subtle pt-6">
            <BrandLogo variant="primary" />
          </div>

          <Link
            href="/shop"
            className="mt-7 inline-flex h-12 items-center gap-2 rounded-sm bg-brand-terracotta px-7 text-xs font-semibold uppercase tracking-[0.12em] text-brand-porcelain hover:bg-brand-burnt-orange"
          >
            Explore the Collection <ArrowRight className="h-4 w-4" />
          </Link>
        </ScrollReveal>

        <div className="lg:col-span-6">
          <div className="grid grid-cols-2 gap-4">
            <ScrollReveal direction="up" delayMs={80}>
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-md border border-border-subtle bg-surface-warm">
                <StoreImage
                  src="/images/prod-set-terracotta.jpg"
                  alt="Pristine terracotta linen matching set"
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover object-top"
                />
              </div>
            </ScrollReveal>
            <ScrollReveal direction="up" delayMs={180}>
              <div className="relative mt-6 aspect-[4/5] w-full overflow-hidden rounded-md border border-border-subtle bg-surface-warm">
                <StoreImage
                  src="/images/prod-outerwear-jacket.jpg"
                  alt="Pristine structured overshirt jacket"
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover object-top"
                />
              </div>
            </ScrollReveal>
          </div>
        </div>
      </div>
    </div>
  );
}
