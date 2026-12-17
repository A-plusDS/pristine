'use client';

import React from 'react';
import Link from 'next/link';
import { Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { PROTOTYPE_CONFIG } from '@/data/catalog';
import { useStore } from '@/store/useStore';
import { BrandLogo } from './BrandLogo';
import { ScrollReveal } from './ScrollReveal';
import { WhatsAppIcon } from './WhatsAppIcon';

export function Footer() {
  const { categories, pickupLocations, storeSettings } = useStore();
  const flagship = pickupLocations[0];
  const waNum = storeSettings.whatsappNumberRaw || PROTOTYPE_CONFIG.whatsappNumberRaw;
  const whatsappGeneralUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(
    "Hello Pristine, please I'm on your website and need some assistance."
  )}`;

  return (
    <footer className="bg-brand-charcoal text-white">
      <div className="mx-auto max-w-container px-4 py-16 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <ScrollReveal delayMs={0} className="lg:col-span-4">
            <BrandLogo variant="inverted" />
            <p className="mt-4 max-w-xs text-xs leading-relaxed text-white/65">
              Fashion too clean to be unseen. Curated contemporary menswear, footwear, and
              accessories in Lekki, Lagos — shipping nationwide.
            </p>
            <div className="mt-5 flex items-center gap-2.5 sm:mt-6 sm:gap-3">
              <a
                href={whatsappGeneralUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-2 rounded-md bg-brand-terracotta px-4 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:bg-brand-burnt-orange sm:h-10 sm:px-5 sm:text-[11px]"
              >
                <WhatsAppIcon className="h-4 w-4" />
                WhatsApp Concierge
              </a>
              <a
                href={storeSettings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Pristine Fashion Closet on Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-md border border-white/20 text-white/80 transition-colors hover:border-brand-terracotta hover:text-white sm:h-10 sm:w-10"
              >
                <Instagram className="h-4 w-4" />
              </a>
            </div>
          </ScrollReveal>

          {/* Shop Categories */}
          <ScrollReveal delayMs={70} className="lg:col-span-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/50">
              Shop
            </h3>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs text-white/80 lg:grid-cols-1">
              {categories.map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/categories/${cat.slug}`}
                    className="transition-colors hover:text-brand-terracotta"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </ScrollReveal>

          {/* Client Service */}
          <ScrollReveal delayMs={140} className="lg:col-span-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/50">
              Navigate
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-white/80">
              <li>
                <Link href="/shop" className="hover:text-brand-terracotta">
                  Shop All
                </Link>
              </li>
              <li>
                <Link href="/brands" className="hover:text-brand-terracotta">
                  Shop by Brand
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-brand-terracotta">
                  Contact &amp; Store Pickup
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:text-brand-terracotta">
                  Order Lookup
                </Link>
              </li>
              <li>
                <Link href="/policies" className="hover:text-brand-terracotta">
                  Delivery &amp; Policies
                </Link>
              </li>
            </ul>
          </ScrollReveal>

          {/* Lekki Boutique & Contact */}
          <ScrollReveal delayMs={210} className="lg:col-span-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/50">
              Visit &amp; Contact
            </h3>
            <ul className="mt-4 space-y-3 text-xs text-white/75">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-terracotta" />
                <span>
                  {flagship?.streetAddress ?? storeSettings.storeAddress}, {flagship?.city ?? 'Lagos'}
                  <span className="mt-1 block text-[11px] text-white/50">
                    {storeSettings.deliverySummaryShort}
                  </span>
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-3.5 w-3.5 shrink-0 text-brand-terracotta" />
                <a href={whatsappGeneralUrl} className="hover:text-white">
                  {storeSettings.whatsappDisplay}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-3.5 w-3.5 shrink-0 text-brand-terracotta" />
                <a
                  href={`mailto:${storeSettings.supportEmail}`}
                  className="break-all hover:text-white"
                >
                  {storeSettings.supportEmail}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Instagram className="h-3.5 w-3.5 shrink-0 text-brand-terracotta" />
                <a
                  href={storeSettings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white"
                >
                  {storeSettings.instagramHandle}
                </a>
              </li>
            </ul>
          </ScrollReveal>
        </div>

        <ScrollReveal delayMs={120}>
          <div className="mt-14 flex flex-col gap-2 border-t border-white/10 pt-6 text-[11px] text-white/45 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} Pristine Fashion Closet. Since 2017.</p>
            <p>
              Built by{' '}
              <a
                href="https://official-website-alpha-ruby.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white/65 underline-offset-4 transition-colors duration-300 hover:text-brand-terracotta hover:underline"
              >
                A+ Digital Solutions
              </a>
            </p>
          </div>
        </ScrollReveal>
      </div>
    </footer>
  );
}
