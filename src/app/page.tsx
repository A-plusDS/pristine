'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Instagram, Mail, MapPin, Truck } from 'lucide-react';
import { EditorialCategories } from '@/components/EditorialCategories';
import { HeroSlider } from '@/components/HeroSlider';
import { ProductCard } from '@/components/ProductCard';
import { ScrollReveal } from '@/components/ScrollReveal';
import { ShopTheLookSection } from '@/components/ShopTheLookSection';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';
import { PROTOTYPE_CONFIG } from '@/data/catalog';
import { useStore } from '@/store/useStore';

export default function HomePage() {
  const { publicProducts, pickupLocations } = useStore();

  const newArrivals = useMemo(
    () => publicProducts.filter((p) => p.collections.includes('new-arrivals')).slice(0, 4),
    [publicProducts]
  );

  const flagship = pickupLocations[0];
  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${flagship?.streetAddress ?? PROTOTYPE_CONFIG.storeAddress}, ${flagship?.city ?? 'Lagos'}, ${
      flagship?.state ?? 'Lagos'
    }`
  )}`;
  const whatsappStoreUrl = `https://wa.me/${PROTOTYPE_CONFIG.whatsappNumberRaw}?text=${encodeURIComponent(
    'Hello Pristine, please I need help with sizing and placing an order.'
  )}`;
  const whatsappVisitUrl = `https://wa.me/${PROTOTYPE_CONFIG.whatsappNumberRaw}?text=${encodeURIComponent(
    "Hello Pristine, please are you open today? I'd like to stop by your Lekki store."
  )}`;

  return (
    <div className="bg-white">
      <HeroSlider />

      <section className="mx-auto max-w-container px-4 py-10 sm:px-6 sm:py-14 lg:px-10 lg:py-16">
        <ScrollReveal>
          <div className="flex items-baseline justify-between border-b border-border-subtle pb-3.5 sm:pb-4">
            <h2 className="font-display text-base font-semibold uppercase tracking-[0.12em] text-brand-charcoal sm:text-xl">
              New Arrivals
            </h2>
            <Link
              href="/shop?collection=new-arrivals"
              className="group inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-charcoal underline underline-offset-4 transition-colors hover:text-brand-terracotta"
            >
              View All
              <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </ScrollReveal>

        <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:mt-8 sm:gap-x-4 sm:gap-y-8 md:grid-cols-4 lg:gap-x-6">
          {newArrivals.map((product, idx) => (
            <ScrollReveal key={product.id} delayMs={idx * 75}>
              <ProductCard product={product} />
            </ScrollReveal>
          ))}
        </div>
      </section>

      <section id="shop-by-category" className="mx-auto max-w-container px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-14">
        <EditorialCategories
          heading="Shop by Category"
          actionSlot={
            <Link
              href="/shop"
              className="hidden items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-charcoal underline underline-offset-4 transition-colors hover:text-brand-terracotta sm:inline-flex"
            >
              Explore Shop
            </Link>
          }
        />
      </section>

      <div className="border-t border-border-subtle/70">
        <ShopTheLookSection />
      </div>

      <section className="overflow-x-clip border-t border-border-subtle bg-[#FDFBF7]">
        <div className="mx-auto grid max-w-container grid-cols-1 items-center gap-6 px-4 py-10 sm:px-6 sm:py-14 md:grid-cols-12 lg:gap-12 lg:px-10 lg:py-16">
          <ScrollReveal direction="left" className="md:col-span-5">
            <div className="overflow-hidden rounded-md border border-border-subtle bg-[#ECE4D8] shadow-sm">
              <img
                src="/images/visit-pristine-boutique.jpg"
                alt="Pristine Fashion Closet architectural boutique exterior with travertine facade, warm interior lighting, and curated menswear racks"
                loading="eager"
                className="aspect-[16/10] w-full object-cover object-center transition-transform duration-700 ease-out hover:scale-[1.03]"
              />
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right" delayMs={100} className="md:col-span-7">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-brand-terracotta sm:text-[11px]">
              Visit Pristine
            </p>
            <h2 className="mt-1.5 font-display text-xl font-bold uppercase tracking-[0.03em] text-brand-charcoal sm:mt-2 sm:text-3xl">
              Step into our Lekki store.
            </h2>
            <p className="mt-2.5 max-w-lg text-xs leading-relaxed text-ink-secondary sm:mt-3 sm:text-sm">
              Explore pieces in person, confirm your fit, or collect your online order directly
              through in-store pickup.
            </p>

            <div className="mt-4 flex items-start gap-2 text-xs font-medium text-brand-charcoal sm:text-sm">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-terracotta" />
              <span>{PROTOTYPE_CONFIG.storeAddress}</span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-6 sm:gap-3">
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-brand-charcoal px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors duration-200 hover:bg-brand-terracotta sm:h-11 sm:px-6"
              >
                Get Directions
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <a
                href={whatsappVisitUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-brand-charcoal px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-charcoal transition-colors duration-200 hover:bg-brand-charcoal hover:text-white sm:h-11 sm:px-6"
              >
                <WhatsAppIcon className="h-3.5 w-3.5" />
                Contact Store
              </a>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <section className="overflow-x-clip border-t border-border-subtle bg-white">
        <div className="mx-auto max-w-container px-4 py-12 sm:px-6 sm:py-20 lg:px-10 lg:py-24">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
            <ScrollReveal className="lg:col-span-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-brand-terracotta sm:text-[11px]">
                Get in Touch
              </p>
              <h2 className="mt-1.5 font-display text-lg font-bold uppercase tracking-[0.03em] text-brand-charcoal sm:text-2xl">
                Questions, sizing, or private orders?
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-ink-secondary sm:text-sm">
                Reach our team on WhatsApp for sizing advice, Price on Request items, or nationwide
                delivery support.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-md bg-surface-warm px-3.5 py-2 text-[11px] text-ink-secondary sm:text-xs">
                <Truck className="h-3.5 w-3.5 shrink-0 text-brand-terracotta" />
                <span>
                  Est. delivery: <strong className="text-brand-charcoal">24–48 hrs</strong> Lagos ·{' '}
                  <strong className="text-brand-charcoal">48–72 hrs</strong> nationwide
                </span>
              </div>
            </ScrollReveal>

            <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-5 sm:pt-8 sm:pb-16 lg:col-span-7 lg:pb-20">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-2 bottom-2 hidden rounded-t-[999px] border-t border-brand-terracotta/15 bg-gradient-to-b from-[#FDFBF7] via-[#FDFBF7]/45 to-transparent sm:block"
              />
              <svg
                aria-hidden="true"
                viewBox="0 0 600 150"
                fill="none"
                className="pointer-events-none absolute inset-x-3 top-6 hidden h-40 w-[calc(100%-1.5rem)] sm:block"
              >
                <path
                  d="M 28 132 Q 300 -18 572 132"
                  stroke="#C05621"
                  strokeOpacity="0.28"
                  strokeWidth="1.5"
                  strokeDasharray="5 6"
                />
                <circle cx="88" cy="94" r="3.5" fill="#C05621" fillOpacity="0.32" />
                <circle cx="300" cy="57" r="3.5" fill="#C05621" fillOpacity="0.45" />
                <circle cx="512" cy="94" r="3.5" fill="#C05621" fillOpacity="0.32" />
              </svg>

              <ScrollReveal delayMs={60} className="relative h-full">
                <a
                  href={whatsappStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative flex h-full min-w-0 items-center gap-3 rounded-2xl border border-border-subtle bg-[#FDFBF7] px-4 py-4 shadow-sm transition-all duration-300 ease-out hover:border-brand-terracotta hover:shadow-md sm:min-h-[156px] sm:origin-bottom-right sm:-rotate-6 sm:translate-y-12 sm:flex-col sm:items-start sm:justify-between sm:p-5 sm:hover:rotate-0 sm:hover:translate-y-8"
                >
                  <WhatsAppIcon className="h-5 w-5 shrink-0 text-[#25D366]" />
                  <div className="min-w-0 w-full sm:mt-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                      WhatsApp
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-brand-charcoal group-hover:text-brand-terracotta sm:text-[13px]">
                      {PROTOTYPE_CONFIG.whatsappDisplay}
                    </p>
                  </div>
                </a>
              </ScrollReveal>

              <ScrollReveal delayMs={140} className="relative z-10 h-full">
                <a
                  href={PROTOTYPE_CONFIG.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative flex h-full min-w-0 items-center gap-3 rounded-2xl border border-brand-terracotta/30 bg-[#FDFBF7] px-4 py-4 shadow-md transition-all duration-300 ease-out hover:border-brand-terracotta hover:shadow-lg sm:min-h-[156px] sm:-translate-y-4 sm:flex-col sm:items-start sm:justify-between sm:p-5 sm:hover:-translate-y-7"
                >
                  <Instagram className="h-4 w-4 shrink-0 text-brand-terracotta sm:h-5 sm:w-5" />
                  <div className="min-w-0 w-full sm:mt-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                      Instagram
                    </p>
                    <p className="mt-0.5 truncate text-xs font-semibold text-brand-charcoal group-hover:text-brand-terracotta sm:text-[13px]">
                      {PROTOTYPE_CONFIG.instagramHandle}
                    </p>
                  </div>
                </a>
              </ScrollReveal>

              <ScrollReveal delayMs={220} className="relative h-full">
                <a
                  href={`mailto:${PROTOTYPE_CONFIG.supportEmail}`}
                  className="group relative flex h-full min-w-0 items-center gap-3 rounded-2xl border border-border-subtle bg-[#FDFBF7] px-4 py-4 shadow-sm transition-all duration-300 ease-out hover:border-brand-terracotta hover:shadow-md sm:min-h-[156px] sm:origin-bottom-left sm:rotate-6 sm:translate-y-12 sm:flex-col sm:items-start sm:justify-between sm:p-5 sm:hover:rotate-0 sm:hover:translate-y-8"
                >
                  <Mail className="h-4 w-4 shrink-0 text-brand-terracotta sm:h-5 sm:w-5" />
                  <div className="min-w-0 w-full sm:mt-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                      Email
                    </p>
                    <p className="mt-0.5 break-all text-xs font-semibold text-brand-charcoal group-hover:text-brand-terracotta sm:text-[13px]">
                      {PROTOTYPE_CONFIG.supportEmail}
                    </p>
                  </div>
                </a>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
