'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Instagram, Mail, MapPin, Truck } from 'lucide-react';
import { EditorialCategories } from '@/components/EditorialCategories';
import { HeroSlider } from '@/components/HeroSlider';
import { ProductCard } from '@/components/ProductCard';
import { ScrollReveal } from '@/components/ScrollReveal';
import { ShopTheLookSection } from '@/components/ShopTheLookSection';
import { StoreImage } from '@/components/StoreImage';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';
import { PROTOTYPE_CONFIG } from '@/data/catalog';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsLocationUrl,
  resolveStorefrontContent,
} from '@/lib/storefront-content';
import { useStore } from '@/store/useStore';

export function HomeClient() {
  const { publicProducts, pickupLocations, storeSettings } = useStore();
  const { boutique } = useMemo(
    () => resolveStorefrontContent(storeSettings.storefrontContent),
    [storeSettings.storefrontContent]
  );

  const newArrivals = useMemo(
    () => publicProducts.filter((p) => p.collections.includes('new-arrivals')).slice(0, 4),
    [publicProducts]
  );

  const flagship = pickupLocations[0];
  const rawAddress = flagship?.streetAddress
    ? `${flagship.streetAddress}, ${flagship.city ?? 'Lekki'}, ${flagship.state ?? 'Lagos'}`
    : storeSettings.storeAddress;
  const mapLocationUrl = buildGoogleMapsLocationUrl(rawAddress);
  const directionsUrl = buildGoogleMapsDirectionsUrl(rawAddress);
  const waNum = storeSettings.whatsappNumberRaw || PROTOTYPE_CONFIG.whatsappNumberRaw;
  const whatsappStoreUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(
    'Hello Pristine, please I need help with sizing and placing an order.'
  )}`;
  const whatsappVisitUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(
    "Hello Pristine, please are you open today? I'd like to stop by your Lekki store."
  )}`;
  const emailAtIndex = storeSettings.supportEmail.indexOf('@');
  const emailLocal =
    emailAtIndex > 0 ? storeSettings.supportEmail.slice(0, emailAtIndex) : storeSettings.supportEmail;
  const emailDomain =
    emailAtIndex > 0 ? storeSettings.supportEmail.slice(emailAtIndex) : '';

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
            <ScrollReveal key={product.id} delayMs={idx * 150} durationMs={1150}>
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

      <section className="flex min-h-[480px] items-center overflow-x-clip border-t border-border-subtle bg-[#FDFBF7] sm:min-h-[540px] lg:min-h-[600px]">
        <div className="mx-auto grid w-full max-w-container grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 md:grid-cols-12 lg:gap-16 lg:px-10 lg:py-28">
          <ScrollReveal direction="left" durationMs={1250} className="md:col-span-6">
            <div className="relative aspect-[16/11] w-full overflow-hidden rounded-md border border-border-subtle bg-[#ECE4D8] shadow-sm sm:aspect-[5/4]">
              <StoreImage
                src={boutique.imageUrl}
                alt={boutique.imageAlt}
                sizes="(max-width: 768px) 100vw, 48vw"
                className="object-cover object-center transition-transform duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.06]"
              />
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right" delayMs={200} durationMs={1250} className="md:col-span-6">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-brand-terracotta sm:text-[11px]">
              {boutique.eyebrow}
            </p>
            <h2 className="mt-2 font-display text-xl font-bold uppercase tracking-[0.03em] text-brand-charcoal sm:mt-3 sm:text-3xl lg:text-[34px] lg:leading-[1.12]">
              {boutique.headline}
            </h2>
            <p className="mt-3.5 max-w-lg text-xs leading-relaxed text-ink-secondary sm:mt-4 sm:text-sm sm:leading-7">
              {boutique.description}
            </p>

            <a
              href={mapLocationUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open exact Google Maps pin for Pristine Fashion Closet, Lekki"
              className="group mt-5 inline-flex max-w-full items-center gap-3 rounded-lg border border-border-default bg-white px-3.5 py-2.5 text-left shadow-sm transition-all duration-200 hover:border-brand-terracotta hover:shadow-md sm:mt-6"
            >
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-accent-subtle text-brand-terracotta transition-colors group-hover:bg-brand-terracotta group-hover:text-white">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 animate-ping rounded-full bg-brand-terracotta/25"
                  style={{ animationDuration: '2.8s' }}
                />
                <MapPin className="relative h-4 w-4" />
              </span>
              <div className="min-w-0">
                <span className="block text-xs font-semibold text-brand-charcoal group-hover:text-brand-terracotta sm:text-sm">
                  {storeSettings.storeAddress}
                </span>
                <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-burnt-orange">
                  View Pin on Google Maps
                  <ArrowUpRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>
            </a>

            <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-8 sm:gap-3.5">
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-md bg-brand-charcoal px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors duration-200 hover:bg-brand-terracotta sm:h-12 sm:px-7"
              >
                Get Directions
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <a
                href={whatsappVisitUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-md border border-brand-charcoal px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-charcoal transition-colors duration-200 hover:bg-brand-charcoal hover:text-white sm:h-12 sm:px-7"
              >
                <WhatsAppIcon className="h-3.5 w-3.5" />
                Contact Store
              </a>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <section className="flex min-h-[480px] items-center overflow-x-clip border-t border-border-subtle bg-white sm:min-h-[540px] lg:min-h-[600px]">
        <div className="mx-auto w-full max-w-container px-4 py-16 sm:px-6 sm:py-24 lg:px-10 lg:py-28">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-16">
            <ScrollReveal className="lg:col-span-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-brand-terracotta sm:text-[11px]">
                Get in Touch
              </p>
              <h2 className="mt-2 font-display text-lg font-bold uppercase tracking-[0.03em] text-brand-charcoal sm:mt-3 sm:text-2xl lg:text-[28px] lg:leading-[1.18]">
                Questions, sizing, or private orders?
              </h2>
              <p className="mt-3.5 text-xs leading-relaxed text-ink-secondary sm:mt-4 sm:text-sm sm:leading-7">
                Reach our team on WhatsApp for sizing advice, Price on Request items, or nationwide
                delivery support.
              </p>
              <div className="mt-6 inline-flex items-center gap-2.5 rounded-md bg-surface-warm px-4 py-2.5 text-[11px] text-ink-secondary sm:text-xs">
                <Truck className="h-3.5 w-3.5 shrink-0 text-brand-terracotta" />
                <span>{storeSettings.deliverySummaryShort}</span>
              </div>
            </ScrollReveal>

            <div className="relative grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-4 sm:pt-12 sm:pb-24 lg:col-span-7 lg:gap-5 lg:pb-28">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-2 bottom-2 hidden rounded-t-[999px] border-t border-brand-terracotta/15 bg-gradient-to-b from-[#FDFBF7] via-[#FDFBF7]/45 to-transparent sm:block"
              />
              <svg
                aria-hidden="true"
                viewBox="0 0 600 150"
                fill="none"
                className="pointer-events-none absolute inset-x-3 top-6 hidden h-44 w-[calc(100%-1.5rem)] sm:block"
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

              <ScrollReveal
                delayMs={120}
                className="relative h-full"
                revealClassName="animate-card-bounce-left"
              >
                <a
                  href={whatsappStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative flex h-full min-w-0 items-center gap-3.5 rounded-2xl border border-border-subtle bg-[#FDFBF7] px-5 py-5 shadow-sm transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-brand-terracotta hover:shadow-md sm:min-h-[188px] sm:origin-bottom-right sm:-rotate-6 sm:translate-y-14 sm:flex-col sm:items-start sm:justify-between sm:px-4 sm:py-5 lg:px-5 lg:py-6 sm:hover:rotate-0 sm:hover:translate-y-10"
                >
                  <WhatsAppIcon className="h-5 w-5 shrink-0 text-[#25D366]" />
                  <div className="min-w-0 w-full sm:mt-5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                      WhatsApp
                    </p>
                    <p className="mt-1 text-xs font-semibold leading-snug text-brand-charcoal group-hover:text-brand-terracotta sm:text-[11.5px] lg:text-[12px] xl:text-[12.5px]">
                      {storeSettings.whatsappDisplay}
                    </p>
                  </div>
                </a>
              </ScrollReveal>

              <ScrollReveal
                delayMs={280}
                className="relative z-10 h-full"
                revealClassName="animate-card-bounce-top"
              >
                <a
                  href={storeSettings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative flex h-full min-w-0 items-center gap-3.5 rounded-2xl border border-brand-terracotta/30 bg-[#FDFBF7] px-5 py-5 shadow-md transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-brand-terracotta hover:shadow-lg sm:min-h-[188px] sm:-translate-y-5 sm:flex-col sm:items-start sm:justify-between sm:px-4 sm:py-5 lg:px-5 lg:py-6 sm:hover:-translate-y-8"
                >
                  <Instagram className="h-4 w-4 shrink-0 text-brand-terracotta sm:h-5 sm:w-5" />
                  <div className="min-w-0 w-full sm:mt-5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                      Instagram
                    </p>
                    <p className="mt-1 break-words text-xs font-semibold leading-snug text-brand-charcoal group-hover:text-brand-terracotta sm:text-[11.5px] lg:text-[12px] xl:text-[12.5px]">
                      {storeSettings.instagramHandle}
                    </p>
                  </div>
                </a>
              </ScrollReveal>

              <ScrollReveal
                delayMs={440}
                className="relative h-full"
                revealClassName="animate-card-bounce-right"
              >
                <a
                  href={`mailto:${storeSettings.supportEmail}`}
                  className="group relative flex h-full min-w-0 items-center gap-3.5 rounded-2xl border border-border-subtle bg-[#FDFBF7] px-5 py-5 shadow-sm transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-brand-terracotta hover:shadow-md sm:min-h-[188px] sm:origin-bottom-left sm:rotate-6 sm:translate-y-14 sm:flex-col sm:items-start sm:justify-between sm:px-4 sm:py-5 lg:px-5 lg:py-6 sm:hover:rotate-0 sm:hover:translate-y-10"
                >
                  <Mail className="h-4 w-4 shrink-0 text-brand-terracotta sm:h-5 sm:w-5" />
                  <div className="min-w-0 w-full sm:mt-5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                      Email
                    </p>
                    <p className="mt-1 flex flex-wrap text-xs font-semibold leading-snug text-brand-charcoal group-hover:text-brand-terracotta sm:text-[11.5px] lg:text-[12px] xl:text-[12.5px]">
                      <span>{emailLocal}</span>
                      {emailDomain && <span>{emailDomain}</span>}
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
