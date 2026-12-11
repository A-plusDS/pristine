'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { StoreImage } from '@/components/StoreImage';

interface HeroStripItem {
  id: string;
  src: string;
  alt: string;
}

/**
 * Glossy dark chocolate-brown luxury menswear campaign panels (product-only, zero humans).
 * Rendered in a seamless 2x continuous horizontal ribbon so products glide smoothly
 * across both mobile and desktop with zero gaps, jumps, or carousel controls.
 */
const HERO_CAMPAIGN_PANELS: HeroStripItem[] = [
  {
    id: 'chocolate-apparel',
    src: '/images/hero-chocolate-apparel.jpg',
    alt: 'Porcelain linen shirt, burnt terracotta overshirt, tailored charcoal trousers, and stacked knit polos on glossy dark chocolate surface',
  },
  {
    id: 'chocolate-accessories',
    src: '/images/hero-chocolate-accessories.jpg',
    alt: 'Minimalist leather sneakers, tailored resort shorts, structured cap, pebbled leather crossbody bag, belt, and matte terracotta bag on glossy dark chocolate surface',
  },
];

export function HeroSlider() {
  return (
    <section
      aria-label="Pristine Fashion Closet Featured Campaign"
      className="relative h-[74svh] min-h-[480px] max-h-[640px] w-full overflow-hidden bg-[#1D110B] md:h-[560px] md:max-h-none lg:h-[630px]"
    >
      {/* Continuous Horizontal Moving Fashion Campaign Background (Seamless 2x Loop) */}
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-[#1D110B]">
        <div className="animate-hero-pan h-full">
          {[0, 1].map((dupIdx) => (
            <div key={dupIdx} className="flex h-full shrink-0">
              {HERO_CAMPAIGN_PANELS.map((panel, idx) => (
                <div
                  key={`${dupIdx}-${panel.id}`}
                  className="relative h-full w-[145vw] shrink-0 overflow-hidden sm:w-[115vw] md:w-[88vw] lg:w-[76vw]"
                >
                  <StoreImage
                    src={panel.src}
                    alt={panel.alt}
                    priority={dupIdx === 0 && idx === 0}
                    loading={dupIdx === 0 ? 'eager' : 'lazy'}
                    sizes="(max-width: 640px) 145vw, (max-width: 768px) 115vw, 76vw"
                    className="object-cover object-center"
                  />
                  {/* Soft dark-chocolate edge feathering so adjacent panels blend seamlessly */}
                  <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#1D110B] to-transparent" />
                  <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#1D110B] to-transparent" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Rich Dark Chocolate-Brown Glossy Depth & Contrast Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#180D08]/86 via-[#23140D]/42 to-[#180D08]/32 md:bg-gradient-to-r md:from-[#180D08]/84 md:via-[#23140D]/44 md:to-[#180D08]/20"
      />
      {/* Subtle Controlled Terracotta Warm Rim Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_78%_30%,rgba(192,86,33,0.14),transparent_62%)]"
      />
      {/* Subtle Architectural Gloss Sheen Line Along Top Edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FDFBF7]/25 to-transparent"
      />

      {/* Approved Hero Copy + Prominent SHOP NOW CTA */}
      <div className="relative z-10 mx-auto flex h-full max-w-container flex-col justify-end px-5 pb-11 sm:px-8 md:justify-center md:pb-0 lg:px-10">
        <div className="max-w-lg text-[#FDFBF7]">
          <h1 className="font-display text-[34px] font-bold leading-[1.08] tracking-[-0.01em] text-[#FDFBF7] [text-shadow:0_2px_18px_rgba(0,0,0,0.45)] sm:text-[44px] lg:text-[52px]">
            Want to see more?
          </h1>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#FDFBF7]/90 [text-shadow:0_1px_12px_rgba(0,0,0,0.4)] sm:mt-4 sm:text-base">
            Explore more styles, products and collections.
          </p>

          <div className="mt-6 sm:mt-8">
            <Link
              href="/shop"
              className="group inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-md bg-brand-terracotta px-9 text-xs font-semibold uppercase tracking-[0.2em] text-white shadow-lg transition-all duration-200 hover:bg-brand-burnt-orange active:bg-brand-burnt-orange sm:h-[52px] sm:w-auto sm:min-w-[230px] sm:text-[13px]"
            >
              SHOP NOW
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
