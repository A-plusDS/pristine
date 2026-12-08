'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, Package, Search } from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { PristineInlineLoader } from '@/components/PristineLoader';
import { formatOrderStatusLabel } from '@/lib/order-statuses';
import { formatNaira, useStore } from '@/store/useStore';
import { Order } from '@/types/commerce';

export default function AccountOrderLookupPage() {
  const { recentOrders, recordRecentOrder, publicProducts, wishlist } = useStore();
  const [tab, setTab] = useState<'orders' | 'wishlist'>('orders');

  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [searching, setSearching] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [matchedOrder, setMatchedOrder] = useState<Order | null>(null);

  const savedProducts = publicProducts.filter((p) => wishlist.includes(p.id));
  const otherRecentOrders = matchedOrder
    ? recentOrders.filter((o) => o.orderNumber !== matchedOrder.orderNumber)
    : recentOrders;

  const statusBadge = (status: string) => {
    if (status === 'DELIVERED' || status === 'CONFIRMED')
      return 'bg-status-success-bg text-status-success';
    if (status === 'CANCELLED' || status === 'REFUNDED')
      return 'bg-status-error-bg text-status-error';
    if (status === 'SHIPPED') return 'bg-status-info-bg text-status-info';
    return 'bg-status-warning-bg text-status-warning';
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setMatchedOrder(null);
    if (!orderNumber.trim() || !phone.trim()) {
      setLookupError('Enter both your order reference and phone number.');
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(
        `/api/orders/lookup?orderNumber=${encodeURIComponent(
          orderNumber.trim().replace(/^#/, '')
        )}&phone=${encodeURIComponent(phone.trim())}`
      );
      const data = (await res.json()) as { ok?: boolean; order?: Order; error?: string };
      if (!res.ok || !data.ok || !data.order) {
        setLookupError(data.error ?? 'No matching order found.');
      } else {
        setMatchedOrder(data.order);
        recordRecentOrder(data.order);
      }
    } catch {
      setLookupError('Could not look up order right now.');
    } finally {
      setSearching(false);
    }
  };

  const renderOrderCard = (order: Order) => (
    <div
      key={order.id}
      className="rounded-md border border-border-subtle bg-white p-5 transition-shadow hover:shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-sm font-bold text-brand-charcoal">
            #{order.orderNumber}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] ${statusBadge(
              order.orderStatus
            )}`}
          >
            {formatOrderStatusLabel(order.orderStatus, order.fulfillmentType)}
          </span>
          <span className="text-xs text-ink-muted">
            {new Date(order.createdAt).toLocaleDateString('en-NG', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              timeZone: 'Africa/Lagos',
            })}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm font-bold text-brand-charcoal tabular-nums">
            {formatNaira(order.totalAmount)}
          </span>
          <Link
            href={`/order-confirmation/${order.orderNumber}`}
            className="text-xs font-semibold text-brand-burnt-orange hover:underline"
          >
            View Details →
          </Link>
        </div>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-4 text-xs text-ink-secondary">
        <div className="flex flex-wrap gap-3">
          {order.items.map((item) => (
            <span
              key={item.variantId}
              className="inline-flex items-center gap-2 rounded-xs bg-surface-warm px-2.5 py-1"
            >
              <img
                src={item.imageUrl}
                alt={item.productTitle}
                className="h-6 w-5 rounded-xs object-cover"
              />
              {item.quantity}× {item.productTitle} ({item.size})
            </span>
          ))}
        </div>
        <span>
          {order.fulfillmentType === 'STORE_PICKUP' ? 'In-Store Pickup' : 'Home Delivery'} ·{' '}
          {order.paymentMethod.replaceAll('_', ' ')}
        </span>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-container px-4 py-10 sm:px-6 lg:px-10">
      <div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-burnt-orange">
            Track &amp; Saved Items
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-brand-charcoal">
            Order Lookup &amp; Wishlist
          </h1>
          <p className="mt-1 text-xs text-ink-secondary">
            Track any order using your order reference and checkout phone number, or view saved pieces.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'orders', label: `Order Lookup (${recentOrders.length})`, icon: Package },
            { id: 'wishlist', label: `Saved Wishlist (${savedProducts.length})`, icon: Heart },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as 'orders' | 'wishlist')}
                className={`inline-flex items-center gap-2 rounded-sm border px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em] transition-colors ${
                  active
                    ? 'border-brand-terracotta bg-brand-terracotta text-brand-porcelain'
                    : 'border-border-default bg-white text-brand-charcoal hover:border-brand-charcoal'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'orders' && (
        <div className="mt-8 space-y-8">
          <form
            onSubmit={handleLookup}
            className="rounded-md border border-border-subtle bg-white p-5 sm:p-6"
          >
            <h2 className="font-display text-base font-semibold text-brand-charcoal">
              Track an Order
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              Enter your order reference (e.g. <span className="font-mono">PRF-202612-1234</span> or{' '}
              <span className="font-mono">ORD-WA-8941</span>) and the phone number used at checkout.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
              <input
                type="text"
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="Order Reference (e.g. PRF-202612-1234)"
                className="h-11 rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm uppercase focus:border-brand-terracotta focus:bg-white focus:outline-none sm:col-span-5"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Checkout Phone Number (+234...)"
                className="h-11 rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none sm:col-span-4"
              />
              <button
                type="submit"
                disabled={searching}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-brand-charcoal px-5 text-xs font-semibold uppercase tracking-[0.12em] text-white hover:bg-brand-terracotta disabled:opacity-50 sm:col-span-3"
              >
                {searching ? (
                  <>
                    <PristineInlineLoader />
                    <span>Searching</span>
                  </>
                ) : (
                  <>
                    <Search className="h-3.5 w-3.5" />
                    Find Order
                  </>
                )}
              </button>
            </div>
            {lookupError && <p className="mt-3 text-xs text-status-error">{lookupError}</p>}
          </form>

          {matchedOrder && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-terracotta">
                  Verified Order Result
                </h3>
                <button
                  type="button"
                  onClick={() => setMatchedOrder(null)}
                  className="text-xs font-medium text-ink-muted hover:text-brand-charcoal hover:underline"
                >
                  Clear result
                </button>
              </div>
              {renderOrderCard(matchedOrder)}
            </div>
          )}

          {otherRecentOrders.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                {matchedOrder ? 'Other Orders on This Device' : 'Orders Placed on This Device'} (
                {otherRecentOrders.length})
              </h2>
              {otherRecentOrders.map((order) => renderOrderCard(order))}
            </div>
          )}
        </div>
      )}

      {tab === 'wishlist' && (
        <div className="mt-8">
          {savedProducts.length === 0 ? (
            <p className="text-sm text-ink-secondary">No saved items in your wishlist yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 lg:gap-x-6">
              {savedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
