'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Search, ShoppingBag, X } from 'lucide-react';
import { StoreImage } from '@/components/StoreImage';
import { formatNaira, useStore } from '@/store/useStore';

export function QuickBuyDrawer() {
  const router = useRouter();
  const {
    quickBuyProductId,
    closeQuickBuy,
    publicProducts,
    storeSettings,
    addToCart,
    setCartOpen,
  } = useStore();

  const activeProduct = useMemo(
    () => publicProducts.find((p) => p.id === quickBuyProductId) ?? null,
    [publicProducts, quickBuyProductId]
  );

  const [renderedProduct, setRenderedProduct] = useState<typeof activeProduct>(null);
  const [panelVisible, setPanelVisible] = useState(false);

  useEffect(() => {
    if (activeProduct && activeProduct.priceState.mode === 'VISIBLE') {
      setRenderedProduct(activeProduct);
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setPanelVisible(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }

    setPanelVisible(false);
    const timer = window.setTimeout(() => {
      setRenderedProduct(null);
    }, 640);
    return () => window.clearTimeout(timer);
  }, [activeProduct]);

  const product = renderedProduct;

  const uniqueColors = useMemo(() => {
    if (!product) return [];
    const grouped = new Map<string, { name: string; hex: string; totalStock: number }>();
    for (const v of product.variants) {
      const existing = grouped.get(v.colorName);
      if (existing) {
        existing.totalStock += v.stockQuantity;
      } else {
        grouped.set(v.colorName, {
          name: v.colorName,
          hex: v.colorHex,
          totalStock: v.stockQuantity,
        });
      }
    }
    return Array.from(grouped.values());
  }, [product]);

  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [qty, setQty] = useState<number>(1);
  const [variantQuery, setVariantQuery] = useState<string>('');

  useEffect(() => {
    if (!product) return;
    const firstColor = product.variants[0]?.colorName ?? '';
    setSelectedColor(firstColor);
    const firstInStock =
      product.variants.find((v) => v.colorName === firstColor && v.stockQuantity > 0) ??
      product.variants[0];
    setSelectedVariantId(firstInStock?.id ?? '');
    setQty(1);
    setVariantQuery('');
  }, [product]);

  if (!product || product.priceState.mode !== 'VISIBLE') return null;

  const variantsForColor = product.variants.filter((v) => v.colorName === selectedColor);
  const selectedVariant =
    variantsForColor.find((v) => v.id === selectedVariantId) ?? variantsForColor[0];
  const displayUnitPrice = selectedVariant?.priceOverride ?? product.priceState.effectivePrice;

  const handleColorPick = (colorName: string) => {
    setSelectedColor(colorName);
    const match =
      product.variants.find((v) => v.colorName === colorName && v.stockQuantity > 0) ??
      product.variants.find((v) => v.colorName === colorName);
    if (match) setSelectedVariantId(match.id);
    setQty(1);
  };

  const handleAddToBag = () => {
    if (!selectedVariant) return;
    const res = addToCart(product.id, selectedVariant.id, qty);
    if (res.ok) {
      closeQuickBuy();
      setCartOpen(true);
    }
  };

  const handleBuyNow = () => {
    if (!selectedVariant) return;
    const res = addToCart(product.id, selectedVariant.id, qty);
    if (res.ok) {
      closeQuickBuy();
      router.push('/checkout');
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-end backdrop-blur-[2px] transition-colors duration-[620ms] ease-out ${
        panelVisible ? 'bg-brand-charcoal/45' : 'pointer-events-none bg-brand-charcoal/0'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`Quick Buy ${product.title}`}
      onClick={closeQuickBuy}
    >
      <div
        className={`flex h-full w-full max-w-md flex-col bg-brand-porcelain shadow-2xl transition-transform duration-[620ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
          panelVisible ? 'translate-x-0' : 'translate-x-full'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border-subtle px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-burnt-orange">
              Quick Buy
            </p>
            <h2 className="font-display text-lg font-semibold text-brand-charcoal">
              Select Your Fit
            </h2>
          </div>
          <button
            type="button"
            onClick={closeQuickBuy}
            aria-label="Close Quick Buy"
            className="flex h-9 w-9 items-center justify-center rounded-sm text-brand-charcoal hover:bg-surface-warm"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-x-hidden overflow-y-auto px-6 py-5">
          <div className="flex items-start gap-4">
            <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-sm border border-border-subtle bg-surface-warm">
              {product.images[0]?.url && (
                <StoreImage
                  src={product.images[0].url}
                  alt={product.title}
                  sizes="96px"
                  className="object-cover object-top"
                />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="break-words text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-terracotta">
                {product.brandName}{' '}
                <span className="font-normal text-ink-muted">· {product.subCategory}</span>
              </p>
              <h3 className="mt-1 break-words text-base font-semibold leading-snug text-brand-charcoal">
                {product.title}
              </h3>
              <div className="mt-2 flex flex-wrap items-baseline gap-2 tabular-nums">
                <span className="text-lg font-semibold text-brand-charcoal">
                  {formatNaira(displayUnitPrice)}
                </span>
                {!selectedVariant?.priceOverride && product.priceState.salePrice && (
                  <span className="text-xs text-ink-muted line-through">
                    {formatNaira(product.priceState.basePrice)}
                  </span>
                )}
              </div>
              <Link
                href={`/product/${product.slug}`}
                onClick={closeQuickBuy}
                className="mt-2 inline-block text-xs font-medium text-brand-burnt-orange hover:underline"
              >
                View full product details →
              </Link>
            </div>
          </div>

          {(uniqueColors.length >= 4 || product.variants.length >= 8) && (
            <div className="mt-4 rounded-sm border border-border-subtle bg-surface-warm/60 p-2">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-muted" />
                <input
                  type="text"
                  value={variantQuery}
                  onChange={(e) => setVariantQuery(e.target.value)}
                  placeholder="Find colour or size (e.g. Black, XL)..."
                  aria-label="Search colour or size"
                  className="h-8 w-full rounded-xs border border-border-default bg-white pl-8 pr-7 text-xs focus:border-brand-terracotta focus:outline-none"
                />
                {variantQuery && (
                  <button
                    type="button"
                    onClick={() => setVariantQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 text-ink-muted hover:text-brand-charcoal"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
              {variantQuery.trim() && (() => {
                const tokens = variantQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
                const matches = product.variants.filter((v) =>
                  tokens.every((t) => `${v.colorName} ${v.size}`.toLowerCase().includes(t))
                );
                return (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {matches.length === 0 ? (
                      <span className="text-[11px] text-ink-secondary">
                        No matching colour/size found.
                      </span>
                    ) : (
                      matches.slice(0, 10).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          disabled={m.stockQuantity === 0}
                          onClick={() => {
                            setSelectedColor(m.colorName);
                            setSelectedVariantId(m.id);
                            setQty(1);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                            m.stockQuantity === 0
                              ? 'cursor-not-allowed border-border-subtle bg-white text-ink-muted line-through'
                              : m.id === selectedVariant?.id
                              ? 'border-brand-terracotta bg-brand-terracotta text-white'
                              : 'border-border-default bg-white text-brand-charcoal hover:border-brand-terracotta'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-black/15"
                            style={{ backgroundColor: m.colorHex }}
                          />
                          {m.colorName} · {m.size}
                        </button>
                      ))
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {uniqueColors.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-[0.12em] text-brand-charcoal">
                  Colour
                </span>
                <span className="text-ink-secondary">{selectedColor}</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                {uniqueColors.map((col) => {
                  const active = col.name === selectedColor;
                  const soldOutAll = col.totalStock === 0;
                  return (
                    <button
                      key={col.name}
                      type="button"
                      onClick={() => handleColorPick(col.name)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                        active
                          ? 'border-brand-terracotta bg-surface-accent-subtle text-brand-charcoal'
                          : soldOutAll
                          ? 'border-border-subtle bg-surface-warm/60 text-ink-muted'
                          : 'border-border-default bg-white text-ink-secondary hover:border-border-strong'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-border-strong"
                        style={{ backgroundColor: col.hex }}
                      />
                      <span className={soldOutAll && !active ? 'line-through' : ''}>
                        {col.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-6">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-[0.12em] text-brand-charcoal">
                Select Size
              </span>
              {selectedVariant && (
                <span
                  className={`font-medium ${
                    selectedVariant.stockQuantity === 0
                      ? 'text-status-error'
                      : selectedVariant.stockQuantity <= selectedVariant.lowStockThreshold
                      ? 'text-status-warning'
                      : 'text-status-success'
                  }`}
                >
                  {selectedVariant.stockQuantity === 0
                    ? 'Out of stock'
                    : selectedVariant.stockQuantity <= selectedVariant.lowStockThreshold
                    ? `Only ${selectedVariant.stockQuantity} left`
                    : `${selectedVariant.stockQuantity} in stock`}
                </span>
              )}
            </div>
            <div className="mt-2.5 grid grid-cols-5 gap-2">
              {variantsForColor.map((variant) => {
                const active = variant.id === selectedVariant?.id;
                const disabled = variant.stockQuantity === 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setSelectedVariantId(variant.id);
                      setQty(1);
                    }}
                    className={`flex h-11 items-center justify-center rounded-sm border text-xs font-semibold transition-all ${
                      disabled
                        ? 'cursor-not-allowed border-border-subtle bg-surface-warm/70 text-ink-muted line-through'
                        : active
                        ? 'border-brand-terracotta bg-brand-terracotta text-brand-porcelain shadow-sm'
                        : 'border-border-default bg-white text-brand-charcoal hover:border-brand-charcoal'
                    }`}
                  >
                    {variant.size}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between rounded-md border border-border-subtle bg-surface-warm px-4 py-3">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-charcoal">
              Quantity
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-xs border border-border-default bg-white text-sm font-medium hover:border-brand-charcoal"
              >
                −
              </button>
              <span className="w-6 text-center text-sm font-semibold tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() =>
                  setQty((q) => Math.min(selectedVariant?.stockQuantity ?? 1, q + 1))
                }
                className="flex h-8 w-8 items-center justify-center rounded-xs border border-border-default bg-white text-sm font-medium hover:border-brand-charcoal"
              >
                +
              </button>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2 text-xs text-ink-secondary">
            <Check className="h-4 w-4 shrink-0 text-status-success" />
            <span>{storeSettings.deliverySummaryShort}</span>
          </div>
        </div>

        <div className="space-y-2.5 border-t border-border-subtle bg-white p-5">
          <button
            type="button"
            disabled={!selectedVariant || selectedVariant.stockQuantity === 0}
            onClick={handleBuyNow}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-brand-terracotta px-5 text-sm font-medium tracking-[0.04em] text-brand-porcelain transition-all hover:bg-brand-burnt-orange hover:shadow-terracotta disabled:cursor-not-allowed disabled:opacity-50"
          >
            Buy Now — {formatNaira(displayUnitPrice * qty)}
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={!selectedVariant || selectedVariant.stockQuantity === 0}
            onClick={handleAddToBag}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-md border border-brand-charcoal bg-transparent px-5 text-sm font-medium text-brand-charcoal transition-colors hover:bg-brand-charcoal hover:text-brand-porcelain disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShoppingBag className="h-4 w-4" />
            Add to Shopping Bag
          </button>
        </div>
      </div>
    </div>
  );
}
