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
import { STORE_PICKUP_LOCATIONS } from '@/data/catalog';
import { PristineInlineLoader, PristineLoader } from '@/components/PristineLoader';
import { StoreImage } from '@/components/StoreImage';
import { detectDeliveryZoneFromLocation } from '@/lib/pricing';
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
    deliveryZones,
    storeSettings,
    applyPromoCode,
    removePromoCode,
    updateCartQty,
    removeFromCart,
    placeOrder,
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');

  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('HOME_DELIVERY');
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZoneId>(
    deliveryZones[0]?.slug ?? deliveryZones[0]?.id ?? 'within-lekki'
  );
  const [zoneManuallyPicked, setZoneManuallyPicked] = useState(false);
  const [autoDetectedLabel, setAutoDetectedLabel] = useState<string | null>(null);
  const [selectedPickupId, setSelectedPickupId] = useState<string>(pickupLocations[0]?.id ?? '');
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
  const [redirectingOrderNumber, setRedirectingOrderNumber] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedZone =
    deliveryZones.find((z) => z.slug === deliveryZone || z.id === deliveryZone) ??
    deliveryZones[0];

  const syncZoneFromAddress = (nextStreet: string, nextCity: string, nextState: string) => {
    const detected = detectDeliveryZoneFromLocation(
      { street: nextStreet, city: nextCity, state: nextState },
      deliveryZones
    );
    if (!detected) {
      setAutoDetectedLabel(null);
      return;
    }
    const detectedKey = detected.slug ?? detected.id;
    setAutoDetectedLabel(`${detected.name ?? detected.label} (${formatNaira(detected.sampleFee)})`);
    if (!zoneManuallyPicked) {
      setDeliveryZone(detectedKey);
    }
  };
  const flagship =
    pickupLocations.find((p) => p.id === selectedPickupId) ??
    pickupLocations[0] ??
    STORE_PICKUP_LOCATIONS[0];

  const isFreeShipPromo = Boolean(appliedPromo?.freeShipping);
  const shippingFee =
    fulfillmentType === 'STORE_PICKUP' || isFreeShipPromo ? 0 : selectedZone?.sampleFee ?? 0;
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
    const cleanEmail = customerEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address for your receipt and order confirmation.');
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
      customerEmail: cleanEmail,
      fulfillmentType,
      deliveryZone:
        fulfillmentType === 'HOME_DELIVERY'
          ? selectedZone?.slug ?? selectedZone?.id ?? deliveryZone
          : undefined,
      pickupLocationId: fulfillmentType === 'STORE_PICKUP' ? flagship?.id : undefined,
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
      setRedirectingOrderNumber(res.order.orderNumber);
      window.location.href = res.authorizationUrl;
      return;
    }

    router.push(`/order-confirmation/${res.order.orderNumber}`);
  };

  if (redirectingOrderNumber) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
        <div className="rounded-md border border-border-subtle bg-white p-8 shadow-sm">
          <PristineLoader size="lg" label="Connecting to Paystack..." />
          <h1 className="mt-4 font-display text-xl font-bold text-brand-charcoal">
            Redirecting to Secure Payment
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
            Order reference{' '}
            <strong className="font-mono text-brand-charcoal">#{redirectingOrderNumber}</strong>{' '}
            is reserved for you. Taking you to Paystack&apos;s encrypted checkout — please do not
            close or refresh this window.
          </p>
        </div>
      </div>
    );
  }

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
              No account required — we send your payment receipt by email and confirm delivery via WhatsApp or phone.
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
              <div className="sm:col-span-2">
                <label htmlFor="checkout-email" className="block text-xs font-medium text-brand-charcoal">
                  Email Address * <span className="font-normal text-ink-muted">(for Paystack receipt &amp; order updates)</span>
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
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
                    {storeSettings.deliverySummaryShort}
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
                    Collect in person ({flagship.city}, {flagship.state})
                  </p>
                </div>
              </button>
            </div>

            {fulfillmentType === 'HOME_DELIVERY' ? (
              <div className="mt-5 space-y-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-brand-charcoal">
                      Select Approved Delivery Zone *
                    </label>
                    {autoDetectedLabel && (
                      <span className="rounded-full bg-surface-accent-subtle px-2.5 py-0.5 text-[10px] font-semibold text-brand-burnt-orange">
                        Matched address: {autoDetectedLabel}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 divide-y divide-border-subtle overflow-hidden rounded-sm border border-border-default bg-white">
                    <div className="hidden grid-cols-12 bg-surface-warm px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted sm:grid">
                      <span className="col-span-4">Category</span>
                      <span className="col-span-6">Areas covered</span>
                      <span className="col-span-2 text-right">Delivery</span>
                    </div>
                    {deliveryZones.map((zone) => {
                      const val = zone.slug ?? zone.id;
                      const isSelected = (selectedZone?.slug ?? selectedZone?.id) === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => {
                            setDeliveryZone(val);
                            setZoneManuallyPicked(true);
                          }}
                          className={`grid w-full grid-cols-12 items-start gap-2 px-3.5 py-2.5 text-left transition-colors ${
                            isSelected
                              ? 'bg-surface-accent-subtle/80 ring-1 ring-inset ring-brand-terracotta'
                              : 'hover:bg-surface-warm/50'
                          }`}
                        >
                          <div className="col-span-8 flex items-start gap-2 sm:col-span-4">
                            <span
                              className={`mt-1 h-3.5 w-3.5 shrink-0 rounded-full border ${
                                isSelected
                                  ? 'border-4 border-brand-terracotta bg-white'
                                  : 'border-border-strong bg-white'
                              }`}
                            />
                            <span className="text-xs font-semibold text-brand-charcoal">
                              {zone.name ?? zone.label}
                            </span>
                          </div>
                          <span className="col-span-4 text-right text-xs font-bold text-brand-charcoal tabular-nums sm:hidden">
                            {formatNaira(zone.sampleFee)}
                          </span>
                          <span className="col-span-12 pl-5 text-[11px] leading-relaxed text-ink-secondary sm:col-span-6 sm:pl-0">
                            {zone.areasCovered || zone.etaNote}
                          </span>
                          <span className="hidden text-right text-xs font-bold text-brand-charcoal tabular-nums sm:col-span-2 sm:block">
                            {formatNaira(zone.sampleFee)}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {storeSettings.deliveryConditionsNote && (
                    <p className="mt-2 rounded-xs bg-surface-warm/80 px-3 py-2 text-[11px] text-ink-secondary">
                      <strong className="text-brand-charcoal">Delivery condition:</strong>{' '}
                      {storeSettings.deliveryConditionsNote}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-brand-charcoal">
                    Delivery Address *
                  </label>
                  <input
                    type="text"
                    required={fulfillmentType === 'HOME_DELIVERY'}
                    value={street}
                    onChange={(e) => {
                      const nextStreet = e.target.value;
                      setStreet(nextStreet);
                      syncZoneFromAddress(nextStreet, city, stateName);
                    }}
                    placeholder="House number, street name, estate or area (e.g. Sangotedo, Lekki Phase 1, Epe)"
                    className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label className="block text-xs font-medium text-brand-charcoal">City / Area *</label>
                    <input
                      type="text"
                      required={fulfillmentType === 'HOME_DELIVERY'}
                      value={city}
                      onChange={(e) => {
                        const nextCity = e.target.value;
                        setCity(nextCity);
                        syncZoneFromAddress(street, nextCity, stateName);
                      }}
                      className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-brand-charcoal">State *</label>
                    <input
                      type="text"
                      required={fulfillmentType === 'HOME_DELIVERY'}
                      value={stateName}
                      onChange={(e) => {
                        const nextState = e.target.value;
                        setStateName(nextState);
                        syncZoneFromAddress(street, city, nextState);
                      }}
                      className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-3 rounded-sm border border-border-subtle bg-surface-warm p-4 text-xs text-ink-secondary">
                {pickupLocations.length > 1 && (
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-charcoal">
                      Select Pickup Branch
                    </label>
                    <select
                      value={flagship.id}
                      onChange={(e) => setSelectedPickupId(e.target.value)}
                      className="mt-1 h-9 w-full rounded-sm border border-border-default bg-white px-2.5 text-xs font-medium text-brand-charcoal"
                    >
                      {pickupLocations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name} — {loc.streetAddress}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <p className="text-sm font-semibold text-brand-charcoal">{flagship.name}</p>
                <p>
                  <strong>Pickup Address:</strong> {flagship.streetAddress}, {flagship.city},{' '}
                  {flagship.state}
                </p>
                <p>
                  <strong>Hours:</strong> {flagship.operatingHours}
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
                  <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-xs border border-border-subtle bg-surface-warm">
                    <StoreImage
                      src={item.imageUrl}
                      alt={item.productTitle}
                      sizes="56px"
                      className="object-cover object-top"
                    />
                  </div>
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
                  {fulfillmentType === 'STORE_PICKUP'
                    ? 'In-Store Pickup'
                    : `Delivery (${selectedZone?.name ?? 'Zone'})`}
                </span>
                <span className="font-medium text-brand-charcoal tabular-nums">
                  {isFreeShipPromo
                    ? 'Free (Promo)'
                    : shippingFee === 0
                    ? 'Free'
                    : formatNaira(shippingFee)}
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
