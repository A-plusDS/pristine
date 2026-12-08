'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CreditCard,
  Lock,
  // MessageCircle,
  Store,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react';
import { DELIVERY_ZONES, STORE_PICKUP_LOCATIONS } from '@/data/catalog';
import { PristineInlineLoader } from '@/components/PristineLoader';
import { formatNaira, useStore } from '@/store/useStore';
import { DeliveryZoneId, FulfillmentType, PaymentMethod } from '@/types/commerce';

export default function CheckoutPage() {
  const router = useRouter();
  const {
    cart,
    cartSubtotal,
    cartDiscount,
    appliedPromoCode,
    appliedPromo,
    pickupLocations,
    applyPromoCode,
    removePromoCode,
    updateCartQty,
    removeFromCart,
    placeOrder,
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('HOME_DELIVERY');
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZoneId>('lagos-island');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('Lagos');
  const [stateName, setStateName] = useState('Lagos');
  const [customerNotes, setCustomerNotes] = useState('');

  // WhatsApp-Assisted payment is temporarily commented out; all payments go through Paystack.
  const paymentMethod: PaymentMethod = 'PAYSTACK';
  const [promoInput, setPromoInput] = useState('');
  const [promoMsg, setPromoMsg] = useState<string | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedZone = DELIVERY_ZONES.find((z) => z.id === deliveryZone) ?? DELIVERY_ZONES[0];
  const flagship = pickupLocations[0] ?? STORE_PICKUP_LOCATIONS[0];

  const isFreeShipPromo = Boolean(appliedPromo?.freeShipping);
  const shippingFee =
    fulfillmentType === 'STORE_PICKUP' || isFreeShipPromo ? 0 : selectedZone.sampleFee;
  const finalTotal = Math.max(0, cartSubtotal - cartDiscount + shippingFee);

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    setPromoLoading(true);
    const res = await applyPromoCode(promoInput);
    setPromoMsg(res.message);
    if (res.ok) setPromoInput('');
    setPromoLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (!customerName.trim() || !customerPhone.trim()) {
      setError('Please enter your full name and phone number.');
      return;
    }
    if (fulfillmentType === 'HOME_DELIVERY' && (!street.trim() || !city.trim())) {
      setError('Please provide your delivery street address and city.');
      return;
    }

    setSubmitting(true);
    const res = await placeOrder({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      fulfillmentType,
      deliveryZone: fulfillmentType === 'HOME_DELIVERY' ? deliveryZone : undefined,
      shippingAddress:
        fulfillmentType === 'HOME_DELIVERY'
          ? { street: street.trim(), city: city.trim(), state: stateName.trim(), country: 'Nigeria' }
          : undefined,
      paymentMethod,
      customerNotes: customerNotes.trim() || undefined,
    });

    if (!res.ok || !res.order) {
      setError(res.error ?? 'Could not complete order. Please try again.');
      setSubmitting(false);
      return;
    }

    if (res.authorizationUrl) {
      window.location.href = res.authorizationUrl;
      return;
    }

    router.push(`/order-confirmation/${res.order.orderNumber}`);
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-container px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-2xl font-bold text-brand-charcoal">
          Your bag is empty
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Add publicly priced items to your shopping bag before checking out.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex h-11 items-center rounded-sm bg-brand-terracotta px-6 text-xs font-semibold uppercase tracking-[0.12em] text-brand-porcelain"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-container px-4 py-7 sm:px-6 sm:py-10 lg:px-10">
      <div className="border-b border-border-subtle pb-4 sm:pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-burnt-orange">
          Fast Checkout
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-brand-charcoal sm:text-3xl">
          Complete Your Order
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-6 sm:mt-8 lg:grid-cols-12 lg:gap-8">
        <div className="space-y-5 sm:space-y-6 lg:col-span-7">
          {error && (
            <div className="rounded-sm border border-status-error/30 bg-status-error-bg px-4 py-3 text-sm text-status-error">
              {error}
            </div>
          )}

          <section className="rounded-md border border-border-subtle bg-white p-5 sm:p-6">
            <h2 className="font-display text-base font-semibold text-brand-charcoal sm:text-lg">
              1. Your Details
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              No account or email required — we use your phone number to confirm delivery or pickup.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="checkout-name" className="block text-xs font-medium text-brand-charcoal">
                  Full Name *
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Chike Obi"
                  className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="checkout-phone" className="block text-xs font-medium text-brand-charcoal">
                  Phone / WhatsApp Number *
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+234 800 000 0000"
                  className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </section>

          <section className="rounded-md border border-border-subtle bg-white p-5 sm:p-6">
            <h2 className="font-display text-base font-semibold text-brand-charcoal sm:text-lg">
              2. Delivery or Store Pickup
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setFulfillmentType('HOME_DELIVERY')}
                className={`flex items-start gap-3 rounded-sm border p-4 text-left transition-all ${
                  fulfillmentType === 'HOME_DELIVERY'
                    ? 'border-brand-terracotta bg-surface-accent-subtle'
                    : 'border-border-default bg-surface-warm/40 hover:border-border-strong'
                }`}
              >
                <Truck className="mt-0.5 h-5 w-5 shrink-0 text-brand-terracotta" />
                <div>
                  <p className="text-sm font-semibold text-brand-charcoal">Home Delivery</p>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Est. 24–48 hrs in Lagos · 48–72 hrs nationwide
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFulfillmentType('STORE_PICKUP')}
                className={`flex items-start gap-3 rounded-sm border p-4 text-left transition-all ${
                  fulfillmentType === 'STORE_PICKUP'
                    ? 'border-brand-terracotta bg-surface-accent-subtle'
                    : 'border-border-default bg-surface-warm/40 hover:border-border-strong'
                }`}
              >
                <Store className="mt-0.5 h-5 w-5 shrink-0 text-brand-terracotta" />
                <div>
                  <p className="text-sm font-semibold text-brand-charcoal">
                    Store Pickup <span className="text-status-success">(Free)</span>
                  </p>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Collect in person at Lekki, Lagos
                  </p>
                </div>
              </button>
            </div>

            {fulfillmentType === 'HOME_DELIVERY' ? (
              <div className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-brand-charcoal">
                    Delivery Zone &amp; Estimated Timeline
                  </label>
                  <select
                    value={deliveryZone}
                    onChange={(e) => setDeliveryZone(e.target.value as DeliveryZoneId)}
                    className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
                  >
                    {DELIVERY_ZONES.map((zone) => (
                      <option key={zone.id} value={zone.id}>
                        {zone.label} — {formatNaira(zone.sampleFee)} ({zone.etaNote})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-brand-charcoal">
                    Delivery Address *
                  </label>
                  <input
                    type="text"
                    required={fulfillmentType === 'HOME_DELIVERY'}
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="House number, street name, estate or landmark"
                    className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label className="block text-xs font-medium text-brand-charcoal">City *</label>
                    <input
                      type="text"
                      required={fulfillmentType === 'HOME_DELIVERY'}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-brand-charcoal">State *</label>
                    <input
                      type="text"
                      required={fulfillmentType === 'HOME_DELIVERY'}
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-1.5 rounded-sm border border-border-subtle bg-surface-warm p-4 text-xs text-ink-secondary">
                <p className="text-sm font-semibold text-brand-charcoal">{flagship.name}</p>
                <p>
                  <strong>Pickup Address:</strong> {flagship.streetAddress}, {flagship.state}
                </p>
                <p>
                  <strong>Instructions:</strong> {flagship.pickupInstructions}
                </p>
              </div>
            )}

            <div className="mt-4">
              <label className="block text-xs font-medium text-brand-charcoal">
                Delivery / Pickup Note (Optional)
              </label>
              <input
                type="text"
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                placeholder="Any fit preference, gate instructions, or preferred pickup time"
                className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
              />
            </div>
          </section>

          <section className="rounded-md border border-border-subtle bg-white p-5 sm:p-6">
            <h2 className="font-display text-base font-semibold text-brand-charcoal sm:text-lg">
              3. Payment Method
            </h2>
            <div className="mt-4 space-y-3">
              <div className="flex w-full items-start gap-3.5 rounded-sm border border-brand-terracotta bg-surface-accent-subtle p-4 text-left">
                <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-brand-terracotta" />
                <div className="flex-1">
                  <span className="text-sm font-semibold text-brand-charcoal">
                    Pay Online (Paystack)
                  </span>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Debit/Credit Cards, Bank Transfer, USSD &amp; Apple Pay.
                  </p>
                </div>
              </div>

              {/* Temporarily disabled: all checkout payments go through Paystack
              <button
                type="button"
                onClick={() => setPaymentMethod('WHATSAPP_ASSISTED')}
                className={`flex w-full items-start gap-3.5 rounded-md border p-4 text-left transition-all ${
                  paymentMethod === 'WHATSAPP_ASSISTED'
                    ? 'border-brand-terracotta bg-surface-accent-subtle'
                    : 'border-border-default bg-surface-warm/40 hover:border-border-strong'
                }`}
              >
                <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand-terracotta" />
                <div className="flex-1">
                  <span className="text-sm font-semibold text-brand-charcoal">
                    WhatsApp-Assisted Checkout
                  </span>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Need assistance with your order? Speak with our team on WhatsApp. A member of
                    the Pristine team can assist you and confirm your payment.
                  </p>
                </div>
              </button>
              */}
            </div>
          </section>
        </div>

        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-md border border-border-subtle bg-white p-5 sm:p-6">
            <h2 className="font-display text-base font-semibold text-brand-charcoal sm:text-lg">
              Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h2>

            <ul className="mt-4 max-h-72 divide-y divide-border-subtle overflow-y-auto pr-1">
              {cart.map((item) => (
                <li key={item.variantId} className="flex items-start gap-3 py-3">
                  <img
                    src={item.imageUrl}
                    alt={item.productTitle}
                    className="h-16 w-14 shrink-0 rounded-xs border border-border-subtle bg-surface-warm object-cover object-top"
                  />
                  <div className="min-w-0 flex-1">
                    {item.brandName && (
                      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                        {item.brandName}
                      </p>
                    )}
                    <p className="truncate text-sm font-medium text-brand-charcoal">
                      {item.productTitle}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {item.colorName} · Size {item.size}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="inline-flex items-center rounded-xs border border-border-default bg-white">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.variantId, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="px-2 py-0.5 text-xs font-medium hover:bg-surface-warm"
                        >
                          −
                        </button>
                        <span className="px-2 text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.variantId, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="px-2 py-0.5 text-xs font-medium hover:bg-surface-warm"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.variantId)}
                        aria-label="Remove item"
                        className="text-ink-muted hover:text-status-error"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums">
                    {formatNaira(item.unitPrice * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 border-t border-border-subtle pt-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Discount code"
                  className="h-10 flex-1 rounded-sm border border-border-default bg-surface-warm/50 px-3 text-xs uppercase focus:border-brand-terracotta focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  disabled={promoLoading}
                  onClick={handleApplyPromo}
                  className="inline-flex h-10 items-center justify-center rounded-sm bg-brand-charcoal px-4 text-xs font-semibold uppercase tracking-[0.08em] text-white hover:bg-brand-terracotta disabled:opacity-50"
                >
                  {promoLoading ? <PristineInlineLoader /> : 'Apply'}
                </button>
              </div>
              {promoMsg && <p className="mt-1.5 text-xs text-ink-secondary">{promoMsg}</p>}
              {appliedPromoCode && (
                <div className="mt-2 flex items-center justify-between rounded-xs bg-status-success-bg px-3 py-1.5 text-xs text-status-success">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Tag className="h-3.5 w-3.5" /> {appliedPromoCode}
                  </span>
                  <button type="button" onClick={removePromoCode} className="underline">
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="mt-5 space-y-2 border-t border-border-subtle pt-4 text-sm">
              <div className="flex justify-between text-ink-secondary">
                <span>Subtotal</span>
                <span className="font-medium text-brand-charcoal tabular-nums">
                  {formatNaira(cartSubtotal)}
                </span>
              </div>
              {cartDiscount > 0 && (
                <div className="flex justify-between text-status-success">
                  <span>Discount ({appliedPromoCode})</span>
                  <span className="font-medium tabular-nums">−{formatNaira(cartDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink-secondary">
                <span>
                  {fulfillmentType === 'STORE_PICKUP' ? 'In-Store Pickup' : 'Delivery Fee'}
                </span>
                <span className="font-medium text-brand-charcoal tabular-nums">
                  {shippingFee === 0 ? 'Free' : formatNaira(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border-subtle pt-3 text-base font-bold text-brand-charcoal">
                <span>Total</span>
                <span className="tabular-nums">{formatNaira(finalTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-md bg-brand-terracotta px-5 text-sm font-medium text-white transition-all hover:bg-brand-burnt-orange hover:shadow-terracotta disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <PristineInlineLoader />
                  <span>Processing Order</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  Pay Securely · {formatNaira(finalTotal)}
                </>
              )}
              {/* Temporarily disabled WhatsApp payment CTA:
              paymentMethod === 'WHATSAPP_ASSISTED' ? (
                <>
                  <MessageCircle className="h-4 w-4" />
                  Continue to WhatsApp · {formatNaira(finalTotal)}
                </>
              )
              */}
            </button>
            <p className="mt-2.5 text-center text-[11px] text-ink-muted">
              Encrypted checkout via Paystack · Cards, Bank Transfer, USSD &amp; Apple Pay.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
