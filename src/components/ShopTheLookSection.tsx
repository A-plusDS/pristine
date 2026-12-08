'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MessageCircle, ShoppingBag } from 'lucide-react';
import {
  buildWhatsAppEnquiryUrl,
  formatNaira,
  useStore,
} from '@/store/useStore';
import { ScrollReveal } from './ScrollReveal';

interface OutfitHotspot {
  id: string;
  number: string;
  productSlug: string;
  slotLabel: string;
  styleNote: string;
  top: string;
  left: string;
}

const LOOK_HOTSPOTS: OutfitHotspot[] = [
  {
    id: 'hs-1',
    number: '01',
    productSlug: 'burnt-terracotta-twill-overshirt',
    slotLabel: 'Overshirt',
    styleNote: '340 GSM heavy cotton twill — worn open for clean vertical structure.',
    top: '28%',
    left: '19%',
  },
  {
    id: 'hs-2',
    number: '02',
    productSlug: 'porcelain-cuban-collar-shirt',
    slotLabel: 'Shirt',
    styleNote: 'Crisp porcelain shirting underneath balances the warm terracotta outer layer.',
    top: '35%',
    left: '34%',
  },
  {
    id: 'hs-3',
    number: '03',
    productSlug: 'tailored-charcoal-pleated-trousers',
    slotLabel: 'Trousers',
    styleNote: 'Matte charcoal pleated taper anchors the outfit cleanly.',
    top: '75%',
    left: '31%',
  },
  {
    id: 'hs-4',
    number: '04',
    productSlug: 'sandstone-structured-twill-cap',
    slotLabel: 'Cap',
    styleNote: 'Six-panel sandstone twill cap adds a subtle tonal crown to the look.',
    top: '19%',
    left: '74%',
  },
  {
    id: 'hs-5',
    number: '05',
    productSlug: 'espresso-leather-crossbody-kit',
    slotLabel: 'Crossbody Bag',
    styleNote: 'Structured espresso pebbled leather crossbody with brushed gunmetal hardware.',
    top: '48%',
    left: '68%',
  },
  {
    id: 'hs-6',
    number: '06',
    productSlug: 'matte-espresso-leather-belt',
    slotLabel: 'Belt',
    styleNote: '30mm full-grain matte leather dress belt ties the trousers and bag together.',
    top: '50%',
    left: '87%',
  },
  {
    id: 'hs-7',
    number: '07',
    productSlug: 'porcelain-low-top-leather-sneakers',
    slotLabel: 'Sneakers',
    styleNote: 'Full-grain porcelain leather low-tops with tonal gum cupsoles.',
    top: '77%',
    left: '76%',
  },
];

export function ShopTheLookSection() {
  const { publicProducts, openQuickBuy } = useStore();
  const [activeId, setActiveId] = useState<string>(LOOK_HOTSPOTS[0].id);

  const resolvedHotspots = useMemo(() => {
    return LOOK_HOTSPOTS.map((hs) => ({
      ...hs,
      product: publicProducts.find((p) => p.slug === hs.productSlug) ?? null,
    })).filter((h) => h.product !== null);
  }, [publicProducts]);

  const activeItem =
    resolvedHotspots.find((h) => h.id === activeId) ?? resolvedHotspots[0];

  if (!activeItem || !activeItem.product) return null;

  const activeProduct = activeItem.product;
  const isPriceOnRequest = activeProduct.priceState.mode === 'PRICE_ON_REQUEST';
  const totalStock = activeProduct.variants.reduce((sum, v) => sum + v.stockQuantity, 0);

  return (
    <section className="mx-auto max-w-container overflow-x-clip px-4 py-12 sm:px-6 lg:px-10 lg:py-20">
      <ScrollReveal>
        <div className="flex flex-col justify-between gap-3 border-b border-border-subtle pb-4 sm:flex-row sm:items-end sm:pb-5">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-brand-terracotta sm:text-[11px]">
              A Closer Look
            </p>
            <h2 className="mt-1.5 font-display text-xl font-semibold uppercase tracking-[0.06em] text-brand-charcoal sm:text-2xl lg:text-3xl">
              Shop the Complete Look
            </h2>
          </div>
          <Link
            href="/shop?collection=featured"
            className="group inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-charcoal underline underline-offset-4 transition-colors hover:text-brand-terracotta"
          >
            Shop Complete Look
            <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </ScrollReveal>

      <div className="mt-7 grid grid-cols-1 items-start gap-7 lg:mt-10 lg:grid-cols-12 lg:gap-10">
        <ScrollReveal direction="left" className="lg:col-span-6">
          <div className="relative overflow-hidden border border-border-subtle/60 bg-[#F7F3EC]">
            <img
              src="/images/prod-flatlay-outfit.jpg"
              alt="Complete Pristine menswear outfit flat-lay — burnt-terracotta overshirt, crisp white shirt, charcoal trousers, cap, leather crossbody bag, belt, and off-white leather sneakers"
              loading="eager"
              className="aspect-[3/4] w-full object-cover object-center"
            />
            {resolvedHotspots.map((hs) => {
              const isActive = hs.id === activeItem.id;
              return (
                <button
                  key={hs.id}
                  type="button"
                  onClick={() => setActiveId(hs.id)}
                  aria-label={`Inspect ${hs.product?.title}`}
                  aria-pressed={isActive}
                  style={{ top: hs.top, left: hs.left }}
                  className="group/pin absolute -translate-x-1/2 -translate-y-1/2 focus:outline-none"
                >
                  {isActive && (
                    <span className="pointer-events-none absolute -inset-1.5 rounded-full border border-brand-terracotta/70 animate-ping [animation-duration:2.4s]" />
                  )}
                  <span
                    className={`relative flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-semibold tabular-nums shadow-md transition-all duration-200 sm:h-8 sm:w-8 ${
                      isActive
                        ? 'scale-110 bg-brand-terracotta text-white ring-2 ring-white'
                        : 'bg-white/95 text-brand-charcoal ring-1 ring-black/15 hover:scale-105 hover:bg-brand-charcoal hover:text-white'
                    }`}
                  >
                    {hs.number}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2.5 text-[11px] text-ink-muted">
            Tap any numbered marker on the outfit — or pick any piece below to inspect, buy, or enquire.
          </p>
        </ScrollReveal>

        <ScrollReveal direction="right" delayMs={100} className="hidden flex-col justify-between lg:col-span-6 lg:flex">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-muted">
              Pieces in This Look ({activeItem.number} / {String(resolvedHotspots.length).padStart(2, '0')})
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {resolvedHotspots.map((hs) => {
                const isActive = hs.id === activeItem.id;
                return (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() => setActiveId(hs.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[11px] font-medium transition-colors duration-200 ${
                      isActive
                        ? 'border-brand-terracotta bg-brand-terracotta text-white'
                        : 'border-border-default bg-white text-brand-charcoal hover:border-brand-charcoal'
                    }`}
                  >
                    <span className="tabular-nums opacity-75">{hs.number}</span>
                    {hs.slotLabel}
                  </button>
                );
              })}
            </div>

            <div
              key={activeProduct.id}
              className="animate-fade-up mt-6 border border-border-subtle bg-[#FDFBF7] p-6"
            >
              <div className="flex gap-4">
                <Link
                  href={`/product/${activeProduct.slug}`}
                  className="h-32 w-24 shrink-0 overflow-hidden bg-[#F2EDE6]"
                >
                  <img
                    src={activeProduct.images[0]?.url}
                    alt={activeProduct.title}
                    className="h-full w-full object-cover object-top transition-transform duration-500 hover:scale-105"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-terracotta">
                    {activeItem.number} · {activeProduct.brandName}
                  </p>
                  <Link
                    href={`/product/${activeProduct.slug}`}
                    className="mt-1 block text-base font-semibold leading-snug text-brand-charcoal hover:text-brand-burnt-orange"
                  >
                    {activeProduct.title}
                  </Link>
                  <p className="mt-0.5 text-[11px] text-ink-muted">{activeItem.slotLabel}</p>

                  <div className="mt-2.5">
                    {activeProduct.priceState.mode === 'VISIBLE' ? (
                      <span className="text-base font-semibold text-brand-charcoal tabular-nums">
                        {formatNaira(activeProduct.priceState.effectivePrice)}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-brand-burnt-orange">
                        Price on Request
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-ink-secondary">
                {activeItem.styleNote}
              </p>

              <div className="mt-5 flex flex-wrap gap-2.5">
                {isPriceOnRequest ? (
                  <a
                    href={buildWhatsAppEnquiryUrl(activeProduct.title, activeProduct.slug)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md bg-brand-terracotta px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:bg-brand-burnt-orange"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Enquire on WhatsApp
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={totalStock === 0}
                    onClick={() => openQuickBuy(activeProduct.id)}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md bg-brand-terracotta px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:bg-brand-burnt-orange disabled:opacity-50"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Quick Buy
                  </button>
                )}

                <Link
                  href={`/product/${activeProduct.slug}`}
                  className="inline-flex h-10 items-center justify-center rounded-md border border-brand-charcoal px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-charcoal transition-colors hover:bg-brand-charcoal hover:text-white"
                >
                  View Product
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-border-subtle pt-5">
            <p className="text-xs text-ink-secondary">
              Explore all pieces styled in this look together in our Featured Collection.
            </p>
            <Link
              href="/shop?collection=featured"
              className="group mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-brand-charcoal px-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-white transition-colors duration-200 hover:bg-brand-terracotta"
            >
              Shop the Complete Look
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        </ScrollReveal>

        <ScrollReveal delayMs={80} className="lg:hidden">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
            Pieces Featured in This Look ({resolvedHotspots.length})
          </p>

          <div className="mt-3 divide-y divide-border-subtle border-y border-border-subtle">
            {resolvedHotspots.map((hs) => {
              const prod = hs.product!;
              const isSelected = hs.id === activeItem.id;
              const isPor = prod.priceState.mode === 'PRICE_ON_REQUEST';
              const stock = prod.variants.reduce((sum, v) => sum + v.stockQuantity, 0);

              return (
                <div
                  key={hs.id}
                  onClick={() => setActiveId(hs.id)}
                  className={`flex items-center gap-3 py-3 transition-colors ${
                    isSelected ? 'bg-[#FDFBF7] px-2 -mx-2' : ''
                  }`}
                >
                  <Link
                    href={`/product/${prod.slug}`}
                    className="relative h-16 w-14 shrink-0 overflow-hidden bg-[#F2EDE6]"
                  >
                    <img
                      src={prod.images[0]?.url}
                      alt={prod.title}
                      className="h-full w-full object-cover object-top"
                    />
                    <span className="absolute top-1 left-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-charcoal/85 text-[9px] font-semibold text-white tabular-nums">
                      {hs.number}
                    </span>
                  </Link>

                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-terracotta">
                      {prod.brandName} · {hs.slotLabel}
                    </p>
                    <Link
                      href={`/product/${prod.slug}`}
                      className="block truncate text-[13px] font-medium text-brand-charcoal"
                    >
                      {prod.title}
                    </Link>
                    {prod.priceState.mode === 'VISIBLE' ? (
                      <p className="mt-0.5 text-[13px] font-semibold text-brand-charcoal tabular-nums">
                        {formatNaira(prod.priceState.effectivePrice)}
                      </p>
                    ) : (
                      <p className="mt-0.5 text-[11px] font-semibold text-brand-burnt-orange">
                        Price on Request
                      </p>
                    )}
                  </div>

                  <div className="shrink-0">
                    {isPor ? (
                      <a
                        href={buildWhatsAppEnquiryUrl(prod.title, prod.slug)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-md bg-brand-terracotta px-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-white"
                      >
                        <MessageCircle className="h-3 w-3" />
                        Enquire
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled={stock === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          openQuickBuy(prod.id);
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-md bg-brand-charcoal px-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-white active:bg-brand-terracotta disabled:opacity-40"
                      >
                        <ShoppingBag className="h-3 w-3" />
                        Buy
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <Link
            href="/shop?collection=featured"
            className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-brand-charcoal px-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-brand-terracotta"
          >
            Shop the Complete Look
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </ScrollReveal>
      </div>
    </section>
  );
}
