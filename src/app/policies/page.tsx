import React from 'react';

export default function PoliciesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brand-burnt-orange">
        Business Policies
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-brand-charcoal">
        Delivery, Store Pickup &amp; Returns
      </h1>
      <p className="mt-2 text-xs text-ink-muted">
        Pristine Fashion Closet · Block 117, T.F. Kuboye Road, Lekki, Lagos.
      </p>

      <div className="mt-8 space-y-8 text-sm leading-relaxed text-ink-secondary">
        <section className="rounded-md border border-border-subtle bg-white p-6">
          <h2 className="font-display text-lg font-semibold text-brand-charcoal">
            1. Delivery Policy &amp; Estimated Timelines
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>
              <strong>Within Lagos:</strong> Estimated delivery time is{' '}
              <strong>24–48 hours</strong> from order confirmation.
            </li>
            <li>
              <strong>Nationwide (Outside Lagos):</strong> Estimated delivery time is{' '}
              <strong>48–72 hours</strong> across Nigeria via trusted courier partners.
            </li>
            <li>
              <strong>Note on Estimates:</strong> Delivery windows are realistic estimates rather
              than strict guarantees and may vary slightly due to courier dispatch schedules or
              public holidays.
            </li>
            <li>
              <strong>International Shipping:</strong> Coverage and courier fees are confirmed on
              request prior to dispatch.
            </li>
          </ul>
        </section>

        <section className="rounded-md border border-border-subtle bg-white p-6">
          <h2 className="font-display text-lg font-semibold text-brand-charcoal">
            2. Physical Store Pickup
          </h2>
          <p className="mt-2">
            Store pickup is complimentary. Customers receive confirmation when their order reaches{' '}
            <strong>Ready for Pickup</strong> status. Please present your order number and valid ID
            at collection.
          </p>
        </section>

        <section className="rounded-md border border-border-subtle bg-white p-6">
          <h2 className="font-display text-lg font-semibold text-brand-charcoal">
            3. Returns, Exchanges &amp; Refunds
          </h2>
          <p className="mt-2">
            Unworn items with original tags attached are eligible for size exchange or review within
            the official return window confirmed by Pristine Fashion Closet. Underwear and hygiene
            essentials are non-returnable once unsealed.
          </p>
        </section>
      </div>
    </div>
  );
}
