'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { StoreImage } from '@/components/StoreImage';
import { formatNaira, useStore } from '@/store/useStore';

export function CartDrawer() {
  const {
    isCartOpen,
    setCartOpen,
    cart,
    cartSubtotal,
    cartDiscount,
    appliedPromoCode,
    updateCartQty,
    removeFromCart,
    clearCart,
  } = useStore();

  if (!isCartOpen) return null;

  const estimatedTotal = Math.max(0, cartSubtotal - cartDiscount);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-brand-charcoal/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      onClick={() => setCartOpen(false)}
    >
      <div
        className="animate-slide-in-right flex h-full w-full max-w-md flex-col bg-brand-porcelain shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border-subtle px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-brand-terracotta" />
            <h2 className="font-display text-lg font-semibold text-brand-charcoal">
              Shopping Bag ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close shopping bag"
            className="flex h-9 w-9 items-center justify-center rounded-sm text-brand-charcoal hover:bg-surface-warm"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-warm border border-border-subtle">
              <ShoppingBag className="h-7 w-7 text-ink-muted" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-brand-charcoal">
              Your shopping bag is empty
            </h3>
            <p className="mt-1.5 max-w-xs text-sm text-ink-secondary">
              Explore our sets, shirting, trousers, and outerwear crafted for effortless daily rotation.
            </p>
            <Link
              href="/shop"
              onClick={() => setCartOpen(false)}
              className="mt-6 inline-flex h-11 items-center justify-center rounded-sm bg-brand-terracotta px-6 text-sm font-medium text-brand-porcelain transition-colors hover:bg-brand-burnt-orange"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-border-subtle">
              {cart.map((item) => (
                <div key={item.variantId} className="flex gap-4 py-4">
                  <Link
                    href={`/product/${item.productSlug}`}
                    onClick={() => setCartOpen(false)}
                    className="relative h-24 w-20 shrink-0 overflow-hidden rounded-sm border border-border-subtle bg-surface-warm"
                  >
                    <StoreImage
                      src={item.imageUrl}
                      alt={item.productTitle}
                      sizes="80px"
                      className="object-cover object-top"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/product/${item.productSlug}`}
                        onClick={() => setCartOpen(false)}
                        className="text-sm font-medium text-brand-charcoal hover:text-brand-burnt-orange"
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
                    <p className="mt-1 text-xs text-ink-secondary">
                      {item.colorName} · Size {item.size}
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="inline-flex items-center rounded-xs border border-border-default bg-white">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.variantId, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="flex h-7 w-7 items-center justify-center text-brand-charcoal hover:bg-surface-warm"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.variantId, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="flex h-7 w-7 items-center justify-center text-brand-charcoal hover:bg-surface-warm"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-brand-charcoal tabular-nums">
                        {formatNaira(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-border-subtle bg-white px-6 py-5">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-ink-secondary">
                  <span>Subtotal</span>
                  <span className="font-semibold text-brand-charcoal tabular-nums">
                    {formatNaira(cartSubtotal)}
                  </span>
                </div>
                {cartDiscount > 0 && (
                  <div className="flex justify-between text-status-success text-xs">
                    <span>Discount ({appliedPromoCode})</span>
                    <span className="font-semibold tabular-nums">−{formatNaira(cartDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs text-ink-muted">
                  <span>Delivery / Store Pickup</span>
                  <span>Calculated at checkout</span>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <Link
                  href="/checkout"
                  onClick={() => setCartOpen(false)}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-brand-terracotta px-5 text-sm font-medium text-brand-porcelain transition-all hover:bg-brand-burnt-orange hover:shadow-terracotta"
                >
                  Proceed to Checkout · {formatNaira(estimatedTotal)}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href="/cart"
                    onClick={() => setCartOpen(false)}
                    className="flex h-10 flex-1 items-center justify-center rounded-md border border-border-default text-xs font-semibold uppercase tracking-[0.08em] text-brand-charcoal hover:border-brand-charcoal"
                  >
                    View Full Bag
                  </Link>
                  <button
                    type="button"
                    onClick={clearCart}
                    className="h-10 rounded-md px-3 text-xs font-medium text-ink-muted hover:text-status-error"
                  >
                    Clear Bag
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
