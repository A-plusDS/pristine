'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  ShoppingBag,
} from 'lucide-react';
import {
  buildWhatsAppEnquiryUrl,
  formatNaira,
  useStore,
} from '@/store/useStore';
import { StoreImage } from '@/components/StoreImage';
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
    left: '87.5%',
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

  const activeIndex = Math.max(
    0,
    resolvedHotspots.findIndex((h) => h.id === activeId)
  );
  const activeItem = resolvedHotspots[activeIndex] ?? resolvedHotspots[0];

  if (!activeItem || !activeItem.product) return null;

  const activeProduct = activeItem.product;
  const isPriceOnRequest = activeProduct.priceState.mode === 'PRICE_ON_REQUEST';
  const totalStock = activeProduct.variants.reduce((sum, v) => sum + v.stockQuantity, 0);
  const availableSizes = Array.from(
    new Set(
      activeProduct.variants
        .filter((v) => v.isActive && v.stockQuantity > 0)
        .map((v) => v.size)
    )
  );
  const totalFormatted = String(resolvedHotspots.length).padStart(2, '0');

  const stepActive = (delta: -1 | 1) => {
    if (resolvedHotspots.length === 0) return;
    const nextIdx = (activeIndex + delta + resolvedHotspots.length) % resolvedHotspots.length;
    setActiveId(resolvedHotspots[nextIdx].id);
  };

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
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-muted tabular-nums">
            {totalFormatted} Curated Pieces · Featured Edit
          </span>
        </div>
      </ScrollReveal>

      <div className="mt-7 grid grid-cols-1 items-start gap-7 lg:mt-10 lg:grid-cols-12 lg:items-stretch lg:gap-10">
        {/* Left: Editorial Flat-Lay with Numbered Pins */}
        <ScrollReveal direction="left" className="lg:col-span-6">
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-sm border border-border-subtle/60 bg-[#F7F3EC]">
            <StoreImage
              src="/images/prod-flatlay-outfit.jpg"
              alt="Complete Pristine menswear outfit flat-lay — burnt-terracotta overshirt, crisp white shirt, charcoal trousers, cap, leather crossbody bag, belt, and off-white leather sneakers"
              sizes="(max-width: 1024px) 100vw, 48vw"
              className="object-cover object-center"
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
                    className={`relative flex h-6 w-6 items-center justify-center rounded-full text-[9.5px] font-semibold tabular-nums shadow-md transition-all duration-200 sm:h-7 sm:w-7 sm:text-[10px] ${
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
          <p className="mt-2.5 hidden text-[11px] text-ink-muted lg:block">
            Select any numbered pin on the outfit — or pick a piece beside it — to inspect, buy, or enquire.
          </p>
          <p className="mt-2.5 text-[11px] text-ink-muted lg:hidden">
            Tap any numbered marker on the outfit — or pick any piece below — to inspect, buy, or enquire.
          </p>
        </ScrollReveal>

        {/* Right (Desktop): Balanced Spotlight Card + Full Look Roster + Collection CTA */}
        <ScrollReveal
          direction="right"
          delayMs={100}
          className="hidden h-full flex-col justify-between gap-4 lg:col-span-6 lg:flex"
        >
          {/* Active Piece Spotlight Card */}
          <div
            key={activeProduct.id}
            className="animate-fade-up rounded-sm border border-border-subtle bg-[#FDFBF7] p-5"
          >
            <div className="flex items-center justify-between border-b border-border-subtle/80 pb-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-terracotta tabular-nums">
                Piece {activeItem.number} / {totalFormatted} · {activeItem.slotLabel}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepActive(-1)}
                  aria-label="Previous piece in look"
                  className="flex h-7 w-7 items-center justify-center rounded-sm border border-border-default bg-white text-brand-charcoal transition-colors hover:border-brand-terracotta hover:text-brand-terracotta"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepActive(1)}
                  aria-label="Next piece in look"
                  className="flex h-7 w-7 items-center justify-center rounded-sm border border-border-default bg-white text-brand-charcoal transition-colors hover:border-brand-terracotta hover:text-brand-terracotta"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-4 flex gap-4">
              <Link
                href={`/product/${activeProduct.slug}`}
                className="relative h-28 w-[88px] shrink-0 overflow-hidden rounded-xs border border-border-subtle bg-[#F2EDE6]"
              >
                {activeProduct.images[0]?.url && (
                  <StoreImage
                    src={activeProduct.images[0].url}
                    alt={activeProduct.title}
                    sizes="88px"
                    className="object-cover object-top transition-transform duration-500 hover:scale-105"
                  />
                )}
              </Link>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                  {activeProduct.brandName}
                </p>
                <Link
                  href={`/product/${activeProduct.slug}`}
                  className="mt-0.5 block text-base font-semibold leading-snug text-brand-charcoal transition-colors hover:text-brand-burnt-orange"
                >
                  {activeProduct.title}
                </Link>

                <div className="mt-1.5 flex items-baseline gap-2.5">
                  {activeProduct.priceState.mode === 'VISIBLE' ? (
                    <span className="text-base font-semibold text-brand-charcoal tabular-nums">
                      {formatNaira(activeProduct.priceState.effectivePrice)}
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-brand-burnt-orange">
                      Price on Request
                    </span>
                  )}
                  <span className="text-[11px] text-ink-muted">
                    {availableSizes.length > 0
                      ? `Sizes: ${availableSizes.join(' · ')}`
                      : 'Currently out of stock'}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                  {activeItem.styleNote}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2.5">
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
                className="inline-flex h-10 items-center justify-center rounded-md border border-brand-charcoal bg-white px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-charcoal transition-colors hover:bg-brand-charcoal hover:text-white"
              >
                View Product
              </Link>
            </div>
          </div>

          {/* All Pieces Roster (Fills Right Column Cleanly with Zero Orphan Pills) */}
          <div className="flex-1 overflow-hidden rounded-sm border border-border-subtle bg-white">
            <div className="flex items-center justify-between border-b border-border-subtle bg-surface-warm/60 px-4 py-2.5">
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                All Pieces in This Look
              </span>
              <span className="text-[10px] font-medium text-ink-muted">
                Click any item to inspect
              </span>
            </div>
            <div className="divide-y divide-border-subtle/80">
              {resolvedHotspots.map((hs) => {
                const prod = hs.product!;
                const isSelected = hs.id === activeItem.id;
                return (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() => setActiveId(hs.id)}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-[#FDFBF7]'
                        : 'bg-white hover:bg-surface-warm/50'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold tabular-nums transition-colors ${
                          isSelected
                            ? 'bg-brand-terracotta text-white'
                            : 'bg-surface-warm text-brand-charcoal'
                        }`}
                      >
                        {hs.number}
                      </span>
                      <div className="relative h-9 w-8 shrink-0 overflow-hidden rounded-xs border border-border-subtle bg-[#F2EDE6]">
                        {prod.images[0]?.url && (
                          <StoreImage
                            src={prod.images[0].url}
                            alt={prod.title}
                            sizes="32px"
                            className="object-cover object-top"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p
                          className={`truncate text-xs font-semibold ${
                            isSelected ? 'text-brand-terracotta' : 'text-brand-charcoal'
                          }`}
                        >
                          {prod.title}
                        </p>
                        <p className="truncate text-[10.5px] text-ink-muted">
                          {prod.brandName} · {hs.slotLabel}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      {prod.priceState.mode === 'VISIBLE' ? (
                        <span className="text-xs font-semibold text-brand-charcoal tabular-nums">
                          {formatNaira(prod.priceState.effectivePrice)}
                        </span>
                      ) : (
                        <span className="text-[10.5px] font-semibold text-brand-burnt-orange">
                          Price on Request
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <Link
            href="/shop?collection=featured"
            className="group inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-md bg-brand-charcoal px-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-white transition-colors duration-200 hover:bg-brand-terracotta"
          >
            Shop All Featured Pieces
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </ScrollReveal>

        {/* Mobile Look Breakdown */}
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
                    {prod.images[0]?.url && (
                      <StoreImage
                        src={prod.images[0].url}
                        alt={prod.title}
                        sizes="56px"
                        className="object-cover object-top"
                      />
                    )}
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
            Shop All Featured Pieces
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </ScrollReveal>
      </div>
    </section>
  );
}
