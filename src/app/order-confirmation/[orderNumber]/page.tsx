'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  Package,
  Store,
  Truck,
} from 'lucide-react';
import { PristineLoader } from '@/components/PristineLoader';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppOrderUrl,
  formatNaira,
  useStore,
} from '@/store/useStore';
import { Order } from '@/types/commerce';

function OrderConfirmationInner() {
  const params = useParams<{ orderNumber: string }>();
  const searchParams = useSearchParams();
  const orderNumber = params?.orderNumber ?? '';
  const { recentOrders, recordRecentOrder, clearCartSilently, refreshCatalog } = useStore();

  const isPaystackCallback =
    searchParams.get('gateway') === 'paystack' && Boolean(searchParams.get('reference'));
  const cached = recentOrders.find((o) => o.orderNumber === orderNumber) ?? null;
  const [order, setOrder] = useState<Order | null>(isPaystackCallback ? null : cached);
  const [loading, setLoading] = useState(!cached || isPaystackCallback);
  const [needsPhone, setNeedsPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [paymentIncompleteMsg, setPaymentIncompleteMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const ref = searchParams.get('reference');
    const gateway = searchParams.get('gateway');

    async function load() {
      let gatewayIncompleteStatus: string | null = null;

      if (gateway === 'paystack' && ref) {
        try {
          const vRes = await fetch(`/api/paystack/verify?reference=${encodeURIComponent(ref)}`);
          const vData = (await vRes.json()) as {
            ok?: boolean;
            status?: string;
            order?: Order;
          };
          if (active && vData.ok && vData.order) {
            setOrder(vData.order);
            recordRecentOrder(vData.order);
            if (vData.order.paymentStatus === 'COMPLETED') {
              clearCartSilently();
              void refreshCatalog();
            }
            setLoading(false);
            return;
          }
          if (!vData.ok && vData.status) {
            gatewayIncompleteStatus = vData.status;
          }
        } catch {
          // continue to lookup
        }
      }

      try {
        const res = await fetch(
          `/api/orders/lookup?orderNumber=${encodeURIComponent(orderNumber)}`,
          { cache: 'no-store' }
        );
        if (!active) return;
        if (res.ok) {
          const data = (await res.json()) as { ok?: boolean; order?: Order };
          if (data.ok && data.order) {
            const isIncompleteGatewayOrder =
              data.order.paymentMethod !== 'WHATSAPP_ASSISTED' &&
              data.order.paymentStatus !== 'COMPLETED';

            if (isIncompleteGatewayOrder) {
              setPaymentIncompleteMsg(
                gatewayIncompleteStatus
                  ? `Paystack reported this payment as "${gatewayIncompleteStatus}". Your shopping bag is still saved so you can try again.`
                  : 'Your payment has not been completed yet. Your shopping bag is still saved if you would like to complete checkout.'
              );
              setOrder(null);
            } else {
              setOrder(data.order);
              recordRecentOrder(data.order);
              if (data.order.paymentStatus === 'COMPLETED') {
                clearCartSilently();
                void refreshCatalog();
              }
            }
            setNeedsPhone(false);
          }
        } else if (res.status === 403) {
          setNeedsPhone(true);
        }
      } catch {
        // rely on cached if any
      } finally {
        if (active) setLoading(false);
      }
    }

    if (orderNumber) load();
    return () => {
      active = false;
    };
  }, [orderNumber, searchParams, recordRecentOrder, clearCartSilently, refreshCatalog]);

  const handlePhoneVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyError(null);
    const res = await fetch(
      `/api/orders/lookup?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(
        phoneInput
      )}`
    );
    const data = (await res.json()) as { ok?: boolean; order?: Order; error?: string };
    if (!res.ok || !data.ok || !data.order) {
      setVerifyError(data.error ?? 'Phone number did not match this order.');
      return;
    }
    setOrder(data.order);
    recordRecentOrder(data.order);
    setNeedsPhone(false);
  };

  if (loading && !order) {
    return (
      <div className="mx-auto max-w-container px-4 py-16">
        <PristineLoader size="lg" label={`Verifying order #${orderNumber}...`} />
      </div>
    );
  }

  if (needsPhone && !order) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-md border border-border-subtle bg-white p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-burnt-orange">
            Order Verification
          </p>
          <h1 className="mt-1 font-display text-xl font-bold text-brand-charcoal">
            Confirm Your Phone Number
          </h1>
          <p className="mt-1.5 text-xs text-ink-secondary">
            To protect your delivery details, enter the phone number used when placing order{' '}
            <strong className="font-mono">#{orderNumber}</strong>.
          </p>
          <form onSubmit={handlePhoneVerify} className="mt-4 space-y-3">
            <input
              type="tel"
              required
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="+234 800 000 0000"
              className="h-11 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
            />
            {verifyError && <p className="text-xs text-status-error">{verifyError}</p>}
            <button
              type="submit"
              className="h-11 w-full rounded-md bg-brand-terracotta text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-brand-burnt-orange"
            >
              View Order Details
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (paymentIncompleteMsg && !order) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-md border border-border-subtle bg-white p-7 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-burnt-orange">
            Payment Incomplete
          </p>
          <h1 className="mt-1 font-display text-xl font-bold text-brand-charcoal">
            We haven&apos;t received payment for #{orderNumber}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
            {paymentIncompleteMsg}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/checkout"
              className="inline-flex h-11 items-center rounded-md bg-brand-terracotta px-6 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-brand-burnt-orange"
            >
              Return to Checkout
            </Link>
            <Link
              href="/shop"
              className="inline-flex h-11 items-center rounded-md border border-border-default bg-white px-5 text-xs font-semibold uppercase tracking-[0.12em] text-brand-charcoal hover:border-brand-charcoal"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-container px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold">Order reference not found</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Look up your order status with your order reference and phone number.
        </p>
        <Link
          href="/account"
          className="mt-6 inline-flex h-11 items-center bg-brand-terracotta px-6 text-xs font-semibold uppercase tracking-[0.12em] text-white"
        >
          Order Lookup
        </Link>
      </div>
    );
  }

  const isWhatsApp = order.paymentMethod === 'WHATSAPP_ASSISTED';

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-status-success-bg text-status-success">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-burnt-orange">
              {isWhatsApp ? 'WhatsApp Order Created' : 'Order Received'}
            </p>
            <h1 className="font-display text-xl font-bold text-brand-charcoal sm:text-2xl">
              Thank you, {order.customerName}
            </h1>
            <p className="text-xs text-ink-secondary">
              Order Reference:{' '}
              <strong className="font-mono text-brand-charcoal">#{order.orderNumber}</strong>
              {order.customerEmail && (
                <>
                  {' '}
                  &middot; Receipt email:{' '}
                  <strong className="text-brand-charcoal">{order.customerEmail}</strong>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="bg-surface-accent-subtle px-2.5 py-1 font-semibold uppercase tracking-[0.06em] text-brand-burnt-orange">
            Status: {order.orderStatus.replaceAll('_', ' ')}
          </span>
          <span className="bg-surface-warm px-2.5 py-1 font-medium uppercase tracking-[0.06em] text-brand-charcoal">
            Payment: {order.paymentStatus} ({order.paymentMethod.replaceAll('_', ' ')})
          </span>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {isWhatsApp && (
            <div className="border border-brand-terracotta/30 bg-surface-accent-subtle/50 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-sm font-semibold uppercase tracking-[0.08em] text-brand-charcoal">
                  Send Your Pre-Formatted WhatsApp Order
                </h2>
                <span className="font-mono text-[11px] font-semibold text-brand-burnt-orange">
                  #{order.orderNumber}
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-secondary">
                Your order is logged. Send this message on WhatsApp so our team can confirm
                availability and payment details right away.
              </p>
              <pre className="mt-3 max-h-44 overflow-auto whitespace-pre-wrap border border-border-subtle bg-white p-3 font-mono text-[11px] leading-relaxed text-brand-charcoal">
                {buildWhatsAppOrderMessage(order)}
              </pre>
              <a
                href={buildWhatsAppOrderUrl(order)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-brand-terracotta px-5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-brand-burnt-orange"
              >
                <MessageCircle className="h-4 w-4" />
                Open WhatsApp &amp; Send Order Message
              </a>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div className="border border-border-subtle bg-surface-warm/60 p-4">
              <p className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.12em] text-brand-charcoal">
                {order.fulfillmentType === 'STORE_PICKUP' ? (
                  <>
                    <Store className="h-3.5 w-3.5 text-brand-terracotta" /> Store Pickup
                  </>
                ) : (
                  <>
                    <Truck className="h-3.5 w-3.5 text-brand-terracotta" /> Home Delivery
                  </>
                )}
              </p>
              {order.fulfillmentType === 'STORE_PICKUP' ? (
                <p className="mt-1.5 leading-relaxed text-ink-secondary">
                  {order.pickupLocationName}
                </p>
              ) : (
                <div className="mt-1.5 space-y-1 leading-relaxed text-ink-secondary">
                  <p>
                    {order.shippingAddress?.street}, {order.shippingAddress?.city},{' '}
                    {order.shippingAddress?.state}
                  </p>
                  <p className="text-[11px] font-medium text-brand-charcoal">
                    {order.deliveryZone === 'lagos-island' || order.deliveryZone === 'lagos-mainland'
                      ? 'Estimated delivery: 24–48 hours within Lagos'
                      : 'Estimated delivery: 48–72 hours nationwide'}
                  </p>
                </div>
              )}
            </div>

            <div className="border border-border-subtle bg-surface-warm/60 p-4">
              <p className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-[0.12em] text-brand-charcoal">
                <Package className="h-3.5 w-3.5 text-brand-terracotta" /> Contact Details
              </p>
              <p className="mt-1.5 leading-relaxed text-ink-secondary">
                <strong className="text-brand-charcoal">{order.customerName}</strong>
                <br />
                {order.customerPhone}
                {order.customerEmail && (
                  <>
                    <br />
                    {order.customerEmail}
                  </>
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="border border-border-subtle bg-white p-4 sm:p-5">
            <h2 className="font-display text-sm font-semibold uppercase tracking-[0.1em] text-brand-charcoal">
              Order Summary ({order.items.reduce((s, i) => s + i.quantity, 0)})
            </h2>

            <ul className="mt-3 max-h-52 divide-y divide-border-subtle overflow-y-auto pr-1">
              {order.items.map((item) => (
                <li key={item.variantId} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={item.imageUrl}
                      alt={item.productTitle}
                      className="h-12 w-10 shrink-0 object-cover object-top bg-surface-warm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-brand-charcoal">
                        {item.productTitle}
                      </p>
                      <p className="text-[11px] text-ink-secondary">
                        {item.colorName} · Size {item.size} × {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-semibold tabular-nums">
                    {formatNaira(item.totalPrice)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-3 space-y-1.5 border-t border-border-subtle pt-3 text-xs">
              <div className="flex justify-between text-ink-secondary">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatNaira(order.subtotal)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-status-success">
                  <span>Discount ({order.couponCode})</span>
                  <span className="tabular-nums">−{formatNaira(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink-secondary">
                <span>Delivery / Pickup</span>
                <span className="tabular-nums">
                  {order.shippingFee === 0 ? 'Free' : formatNaira(order.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border-subtle pt-2.5 text-sm font-bold text-brand-charcoal">
                <span>Total</span>
                <span className="tabular-nums">{formatNaira(order.totalAmount)}</span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                href="/account"
                className="flex h-10 items-center justify-center rounded-md bg-brand-charcoal text-[11px] font-semibold uppercase tracking-[0.1em] text-white transition-colors hover:bg-brand-terracotta"
              >
                Order Lookup
              </Link>
              <Link
                href="/shop"
                className="flex h-10 items-center justify-center gap-1 rounded-md border border-brand-charcoal text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-charcoal transition-colors hover:bg-brand-charcoal hover:text-white"
              >
                Shop More <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-container px-4 py-16">
          <PristineLoader size="lg" label="Loading order confirmation..." />
        </div>
      }
    >
      <OrderConfirmationInner />
    </Suspense>
  );
}
