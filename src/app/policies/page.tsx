'use client';

import React from 'react';
import { formatNaira, useStore } from '@/store/useStore';

export default function PoliciesPage() {
  const { deliveryZones, pickupLocations, storeSettings } = useStore();
  const flagship = pickupLocations[0];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brand-burnt-orange">
        Business Policies
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-brand-charcoal">
        Delivery, Store Pickup &amp; Returns
      </h1>
      <p className="mt-2 text-xs text-ink-muted">
        Pristine Fashion Closet · {storeSettings.storeAddress}.
      </p>

      <div className="mt-8 space-y-8 text-sm leading-relaxed text-ink-secondary">
        <section className="rounded-md border border-border-subtle bg-white p-6">
          <h2 className="font-display text-lg font-semibold text-brand-charcoal">
            1. Delivery Policy &amp; Approved Location Charges
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>
              <strong>Within Lagos:</strong> {storeSettings.deliveryEstimateLagos} from order
              confirmation.
            </li>
            <li>
              <strong>Nationwide (Outside Lagos):</strong> {storeSettings.deliveryEstimateNationwide}{' '}
              across Nigeria via trusted courier partners.
            </li>
            <li>
              <strong>Note on Estimates:</strong> Delivery windows are realistic estimates rather
              than strict guarantees and may vary slightly due to courier dispatch schedules or
              public holidays.
            </li>
          </ul>

          {deliveryZones.length > 0 && (
            <div className="mt-5 overflow-x-auto rounded-sm border border-border-subtle">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border-subtle bg-surface-warm text-[10.5px] uppercase tracking-[0.1em] text-ink-muted">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">Category / Zone</th>
                    <th className="px-3.5 py-2.5 font-semibold">Areas Covered</th>
                    <th className="px-3.5 py-2.5 text-right font-semibold">Delivery</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {deliveryZones.map((zone) => (
                    <tr key={zone.slug ?? zone.id}>
                      <td className="px-3.5 py-2.5 font-semibold whitespace-nowrap text-brand-charcoal">
                        {zone.name ?? zone.label}
                      </td>
                      <td className="px-3.5 py-2.5 text-ink-secondary">
                        {zone.areasCovered || zone.etaNote}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-semibold whitespace-nowrap text-brand-charcoal tabular-nums">
                        {formatNaira(zone.sampleFee)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {storeSettings.deliveryConditionsNote && (
            <p className="mt-3 rounded-xs bg-surface-warm/70 px-3 py-2 text-xs text-brand-charcoal">
              <strong>Delivery condition:</strong> {storeSettings.deliveryConditionsNote}
            </p>
          )}
        </section>

        <section className="rounded-md border border-border-subtle bg-white p-6">
          <h2 className="font-display text-lg font-semibold text-brand-charcoal">
            2. Physical Store Pickup
          </h2>
          <p className="mt-2">
            Store pickup is complimentary at{' '}
            <strong>
              {flagship ? `${flagship.name} (${flagship.streetAddress}, ${flagship.city})` : storeSettings.storeAddress}
            </strong>
            . Customers receive confirmation when their order reaches{' '}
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
