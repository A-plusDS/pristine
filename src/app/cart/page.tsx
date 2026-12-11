'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { PristineInlineLoader } from '@/components/PristineLoader';
import { StoreImage } from '@/components/StoreImage';
import { formatNaira, useStore } from '@/store/useStore';

export default function CartPage() {
  const {
    cart,
    cartSubtotal,
    cartDiscount,
    appliedPromoCode,
    updateCartQty,
    removeFromCart,
    clearCart,
    applyPromoCode,
    removePromoCode,
  } = useStore();

  const [promoInput, setPromoInput] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    setPromoLoading(true);
    const res = await applyPromoCode(promoInput);
    setPromoFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) setPromoInput('');
    setPromoLoading(false);
  };

  const estimatedTotal = Math.max(0, cartSubtotal - cartDiscount);

  return (
    <div className="mx-auto max-w-container px-4 py-10 sm:px-6 lg:px-10">
      <div className="flex flex-col justify-between gap-3 border-b border-border-subtle pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-burnt-orange">
            Shopping Bag
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-brand-charcoal">
            Your Bag ({cart.reduce((s, i) => s + i.quantity, 0)})
          </h1>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="self-start text-xs font-medium text-ink-muted hover:text-status-error sm:self-auto"
          >
            Clear Entire Bag
          </button>
        )}
      </div>

      {cart.length === 0 ? (
        <div className="my-12 rounded-lg border border-border-subtle bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-surface-warm">
            <ShoppingBag className="h-7 w-7 text-ink-muted" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold text-brand-charcoal">
            Your shopping bag is currently empty
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-secondary">
            Browse our contemporary men&apos;s matching sets, shirts, trousers, outerwear, and
            footwear.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-brand-terracotta px-7 text-xs font-semibold uppercase tracking-[0.12em] text-brand-porcelain hover:bg-brand-burnt-orange"
          >
            Continue Shopping <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            {cart.map((item) => (
              <div
                key={item.variantId}
                className="flex flex-col gap-4 rounded-md border border-border-subtle bg-white p-4 sm:flex-row sm:items-center"
              >
                <Link
                  href={`/product/${item.productSlug}`}
                  className="relative h-28 w-24 shrink-0 overflow-hidden rounded-sm border border-border-subtle bg-surface-warm"
                >
                  <StoreImage
                    src={item.imageUrl}
                    alt={item.productTitle}
                    sizes="96px"
                    className="object-cover object-top"
                  />
                </Link>
                <div className="flex flex-1 flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/product/${item.productSlug}`}
                      className="text-base font-medium text-brand-charcoal hover:text-brand-burnt-orange"
                    >
                      {item.productTitle}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.variantId)}
                      aria-label={`Remove ${item.productTitle}`}
                      className="text-ink-muted hover:text-status-error"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-xs text-ink-secondary">
                    Colour: {item.colorName} · Size: {item.size} · SKU: {item.sku}
                  </p>
                  <p className="text-xs text-ink-muted tabular-nums">
                    Unit price: {formatNaira(item.unitPrice)}
                  </p>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-xs border border-border-default bg-brand-porcelain">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.variantId, item.quantity - 1)}
                        className="flex h-8 w-8 items-center justify-center hover:bg-surface-warm"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.variantId, item.quantity + 1)}
                        className="flex h-8 w-8 items-center justify-center hover:bg-surface-warm"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="text-base font-semibold text-brand-charcoal tabular-nums">
                      {formatNaira(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))}

            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-brand-burnt-orange hover:underline"
            >
              ← Continue Shopping
            </Link>
          </div>

          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-md border border-border-subtle bg-white p-6">
              <h2 className="font-display text-lg font-semibold text-brand-charcoal">
                Order Summary
              </h2>

              <form onSubmit={handleApplyPromo} className="mt-5">
                <label className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-secondary">
                  Discount Code
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Enter promo code"
                    className="h-10 flex-1 rounded-sm border border-border-default bg-brand-porcelain px-3 text-sm uppercase focus:border-brand-terracotta focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={promoLoading}
                    className="inline-flex h-10 items-center justify-center rounded-sm bg-brand-charcoal px-4 text-xs font-semibold uppercase tracking-[0.08em] text-brand-porcelain hover:bg-brand-terracotta disabled:opacity-50"
                  >
                    {promoLoading ? <PristineInlineLoader /> : 'Apply'}
                  </button>
                </div>
                {promoFeedback && (
                  <p
                    className={`mt-2 text-xs ${
                      promoFeedback.ok ? 'text-status-success' : 'text-status-error'
                    }`}
                  >
                    {promoFeedback.msg}
                  </p>
                )}
                {appliedPromoCode && (
                  <div className="mt-2.5 flex items-center justify-between rounded-xs bg-status-success-bg px-3 py-1.5 text-xs text-status-success">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Tag className="h-3.5 w-3.5" /> {appliedPromoCode} active
                    </span>
                    <button type="button" onClick={removePromoCode} aria-label="Remove promo">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </form>

              <div className="mt-6 space-y-2.5 border-t border-border-subtle pt-5 text-sm">
                <div className="flex justify-between text-ink-secondary">
                  <span>Subtotal</span>
                  <span className="font-medium text-brand-charcoal tabular-nums">
                    {formatNaira(cartSubtotal)}
                  </span>
                </div>
                {cartDiscount > 0 && (
                  <div className="flex justify-between text-status-success">
                    <span>Discount</span>
                    <span className="font-medium tabular-nums">−{formatNaira(cartDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs text-ink-muted">
                  <span>Delivery / Store Pickup</span>
                  <span>Selected at checkout</span>
                </div>
                <div className="flex justify-between border-t border-border-subtle pt-3 text-base font-semibold text-brand-charcoal">
                  <span>Estimated Total</span>
                  <span className="tabular-nums">{formatNaira(estimatedTotal)}</span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-sm bg-brand-terracotta px-5 text-sm font-medium text-brand-porcelain transition-all hover:bg-brand-burnt-orange hover:shadow-terracotta"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
