'use client';

import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Pencil, Plus, Trash2, Truck, X } from 'lucide-react';
import { formatNaira } from '@/lib/pricing';
import { DeliveryZone, StorePickupLocation, StoreSettings } from '@/types/commerce';

interface StoreSettingsPanelProps {
  deliveryZones: DeliveryZone[];
  pickupLocations: StorePickupLocation[];
  storeSettings: StoreSettings;
  onReload: () => Promise<void>;
  showToast: (text: string, tone?: 'default' | 'success' | 'warning') => void;
}

export function StoreSettingsPanel({
  deliveryZones,
  pickupLocations,
  storeSettings,
  onReload,
  showToast,
}: StoreSettingsPanelProps) {
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings>(storeSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const isDirtyRef = useRef(false);
  const lastSyncedJsonRef = useRef(JSON.stringify(storeSettings));

  const updateSettingsField = <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) => {
    isDirtyRef.current = true;
    setSettingsDraft((prev) => ({ ...prev, [key]: value }));
  };

  useEffect(() => {
    const nextJson = JSON.stringify(storeSettings);
    if (isDirtyRef.current || nextJson === lastSyncedJsonRef.current) return;
    lastSyncedJsonRef.current = nextJson;
    setSettingsDraft(storeSettings);
  }, [storeSettings]);

  const [zoneModalOpen, setZoneModalOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<DeliveryZone | null>(null);
  const [zoneName, setZoneName] = useState('');
  const [zoneAreas, setZoneAreas] = useState('');
  const [zoneFee, setZoneFee] = useState<number>(3500);
  const [zoneEta, setZoneEta] = useState('Estimated 24–48 hours');
  const [zoneOrder, setZoneOrder] = useState<number>(1);
  const [zoneActive, setZoneActive] = useState(true);

  const [pickupModalOpen, setPickupModalOpen] = useState(false);
  const [editingPickup, setEditingPickup] = useState<StorePickupLocation | null>(null);
  const [pickupName, setPickupName] = useState('');
  const [pickupStreet, setPickupStreet] = useState('');
  const [pickupCity, setPickupCity] = useState('Lagos');
  const [pickupState, setPickupState] = useState('Lagos');
  const [pickupPhone, setPickupPhone] = useState('');
  const [pickupHours, setPickupHours] = useState('');
  const [pickupInstructions, setPickupInstructions] = useState('');
  const [pickupActive, setPickupActive] = useState(true);

  const openCreateZone = () => {
    setEditingZone(null);
    setZoneName('');
    setZoneAreas('');
    setZoneFee(5000);
    setZoneEta('Estimated 24–48 hours');
    setZoneOrder(deliveryZones.length + 1);
    setZoneActive(true);
    setZoneModalOpen(true);
  };

  const openEditZone = (zone: DeliveryZone) => {
    setEditingZone(zone);
    setZoneName(zone.name ?? zone.label);
    setZoneAreas(zone.areasCovered ?? '');
    setZoneFee(zone.sampleFee);
    setZoneEta(zone.etaNote);
    setZoneOrder(zone.displayOrder ?? 0);
    setZoneActive(zone.isActive !== false);
    setZoneModalOpen(true);
  };

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/settings', {
      method: editingZone ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        editingZone
          ? {
              resource: 'zone',
              id: editingZone.id,
              name: zoneName.trim(),
              areasCovered: zoneAreas.trim(),
              fee: Number(zoneFee) || 0,
              etaNote: zoneEta.trim(),
              displayOrder: Number(zoneOrder) || 0,
              isActive: zoneActive,
            }
          : {
              resource: 'zone',
              name: zoneName.trim(),
              areasCovered: zoneAreas.trim(),
              fee: Number(zoneFee) || 0,
              etaNote: zoneEta.trim(),
              displayOrder: Number(zoneOrder) || 0,
              isActive: zoneActive,
            }
      ),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      showToast(data.error ?? 'Could not save delivery zone.', 'warning');
      return;
    }
    setZoneModalOpen(false);
    await onReload();
    showToast(editingZone ? 'Delivery zone updated' : 'Delivery zone added', 'success');
  };

  const handleDeleteZone = async (zone: DeliveryZone) => {
    const res = await fetch('/api/admin/settings', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resource: 'zone', id: zone.id }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      showToast(data.error ?? 'Could not delete delivery zone.', 'warning');
      return;
    }
    await onReload();
    showToast('Delivery zone removed');
  };

  const openCreatePickup = () => {
    setEditingPickup(null);
    setPickupName('');
    setPickupStreet('');
    setPickupCity('Lagos');
    setPickupState('Lagos');
    setPickupPhone(settingsDraft.whatsappDisplay);
    setPickupHours('Mon–Sat · 10:00 AM – 7:00 PM');
    setPickupInstructions('Present your order reference (#PRF-XXXX) on arrival.');
    setPickupActive(true);
    setPickupModalOpen(true);
  };

  const openEditPickup = (loc: StorePickupLocation) => {
    setEditingPickup(loc);
    setPickupName(loc.name);
    setPickupStreet(loc.streetAddress);
    setPickupCity(loc.city);
    setPickupState(loc.state);
    setPickupPhone(loc.phoneContact);
    setPickupHours(loc.operatingHours);
    setPickupInstructions(loc.pickupInstructions);
    setPickupActive(loc.isActive !== false);
    setPickupModalOpen(true);
  };

  const handleSavePickup = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/settings', {
      method: editingPickup ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        editingPickup
          ? {
              resource: 'pickup',
              id: editingPickup.id,
              name: pickupName.trim(),
              streetAddress: pickupStreet.trim(),
              city: pickupCity.trim(),
              state: pickupState.trim(),
              phoneContact: pickupPhone.trim(),
              operatingHours: pickupHours.trim(),
              pickupInstructions: pickupInstructions.trim(),
              isActive: pickupActive,
            }
          : {
              resource: 'pickup',
              name: pickupName.trim(),
              streetAddress: pickupStreet.trim(),
              city: pickupCity.trim(),
              state: pickupState.trim(),
              phoneContact: pickupPhone.trim(),
              operatingHours: pickupHours.trim(),
              pickupInstructions: pickupInstructions.trim(),
              isActive: pickupActive,
            }
      ),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      showToast(data.error ?? 'Could not save pickup location.', 'warning');
      return;
    }
    setPickupModalOpen(false);
    await onReload();
    showToast(editingPickup ? 'Pickup location updated' : 'Pickup location added', 'success');
  };

  const handleDeletePickup = async (loc: StorePickupLocation) => {
    const res = await fetch('/api/admin/settings', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resource: 'pickup', id: loc.id }),
    });
    const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
    if (!res.ok || !data.ok) {
      showToast(data.error ?? 'Could not remove pickup location.', 'warning');
      return;
    }
    await onReload();
    showToast(data.message ?? 'Pickup location removed');
  };

  const handleSaveStoreSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settingsDraft),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        showToast(data.error ?? 'Could not save storefront settings.', 'warning');
        return;
      }
      lastSyncedJsonRef.current = JSON.stringify(settingsDraft);
      isDirtyRef.current = false;
      await onReload();
      showToast('Storefront contact & delivery settings saved', 'success');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. Delivery Zones & Approved Fees */}
      <section className="rounded-md border border-border-subtle bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
          <div className="flex items-start gap-2.5">
            <Truck className="mt-0.5 h-5 w-5 text-brand-terracotta" />
            <div>
              <h2 className="font-display text-base font-semibold text-brand-charcoal">
                Approved Delivery Zones &amp; Fees ({deliveryZones.length})
              </h2>
              <p className="text-xs text-ink-secondary">
                Changes sync directly to Checkout and Delivery Policy tables.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openCreateZone}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-brand-terracotta px-3.5 text-xs font-semibold text-white hover:bg-brand-burnt-orange"
          >
            <Plus className="h-3.5 w-3.5" /> Add Delivery Location
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-subtle bg-surface-warm text-[10.5px] uppercase tracking-[0.08em] text-ink-muted">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Category / Zone</th>
                <th className="px-3 py-2.5 font-semibold">Areas Covered</th>
                <th className="px-3 py-2.5 font-semibold">ETA Window</th>
                <th className="px-3 py-2.5 font-semibold">Delivery Fee</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="px-3 py-2.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {deliveryZones.map((zone) => (
                <tr key={zone.id} className="hover:bg-surface-warm/40">
                  <td className="px-3 py-3 font-semibold whitespace-nowrap text-brand-charcoal">
                    {zone.name ?? zone.label}
                  </td>
                  <td className="px-3 py-3 text-ink-secondary max-w-md">
                    {zone.areasCovered || '—'}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-ink-muted">{zone.etaNote}</td>
                  <td className="px-3 py-3 font-bold whitespace-nowrap text-brand-charcoal tabular-nums">
                    {formatNaira(zone.sampleFee)}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        zone.isActive !== false
                          ? 'bg-status-success-bg text-status-success'
                          : 'bg-surface-warm text-ink-muted'
                      }`}
                    >
                      {zone.isActive !== false ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditZone(zone)}
                        aria-label={`Edit ${zone.name ?? zone.label}`}
                        className="flex h-7 w-7 items-center justify-center rounded-xs border border-border-default hover:border-brand-terracotta hover:text-brand-terracotta"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteZone(zone)}
                        aria-label={`Delete ${zone.name ?? zone.label}`}
                        className="flex h-7 w-7 items-center justify-center rounded-xs border border-border-default text-ink-muted hover:border-status-error hover:text-status-error"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. Store Pickup Locations */}
      <section className="rounded-md border border-border-subtle bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-5 w-5 text-brand-terracotta" />
            <div>
              <h2 className="font-display text-base font-semibold text-brand-charcoal">
                Store Pickup Locations ({pickupLocations.length})
              </h2>
              <p className="text-xs text-ink-secondary">
                Edit your Lekki boutique pickup instructions or add additional pickup branches.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openCreatePickup}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-brand-charcoal px-3.5 text-xs font-semibold text-white hover:bg-brand-terracotta"
          >
            <Plus className="h-3.5 w-3.5" /> Add Pickup Location
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {pickupLocations.map((loc) => (
            <div
              key={loc.id}
              className="flex flex-col justify-between rounded-sm border border-border-subtle bg-surface-warm/40 p-4 text-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-brand-charcoal">{loc.name}</p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      loc.isActive !== false
                        ? 'bg-status-success-bg text-status-success'
                        : 'bg-surface-warm text-ink-muted'
                    }`}
                  >
                    {loc.isActive !== false ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="mt-1 text-ink-secondary">
                  {loc.streetAddress}, {loc.city}, {loc.state}
                </p>
                <p className="mt-1 text-ink-muted">Phone: {loc.phoneContact}</p>
                <p className="mt-0.5 text-ink-muted">Hours: {loc.operatingHours}</p>
                <p className="mt-1.5 text-[11px] text-ink-secondary">{loc.pickupInstructions}</p>
              </div>
              <div className="mt-3 flex justify-end gap-1.5 border-t border-border-subtle pt-2.5">
                <button
                  type="button"
                  onClick={() => openEditPickup(loc)}
                  className="inline-flex h-7 items-center gap-1 rounded-xs border border-border-default bg-white px-2.5 font-medium hover:border-brand-terracotta hover:text-brand-terracotta"
                >
                  <Pencil className="h-3 w-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeletePickup(loc)}
                  aria-label={`Delete ${loc.name}`}
                  className="flex h-7 w-7 items-center justify-center rounded-xs border border-border-default bg-white text-ink-muted hover:border-status-error hover:text-status-error"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Global Storefront Contact, Socials & Copy */}
      <section className="rounded-md border border-border-subtle bg-white p-6 shadow-sm">
        <h2 className="font-display text-base font-semibold text-brand-charcoal">
          Storefront Contact, Socials &amp; Delivery Messaging
        </h2>
        <p className="mt-1 text-xs text-ink-secondary">
          Updates phone numbers, support email, Instagram profile, store address, and header ticker
          across the live storefront.
        </p>

        <form onSubmit={handleSaveStoreSettings} className="mt-5 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
          <div>
            <label className="block font-semibold text-brand-charcoal">
              WhatsApp Number (Digits only, e.g. 2349060815608)
            </label>
            <input
              type="text"
              required
              value={settingsDraft.whatsappNumberRaw}
              onChange={(e) =>
                updateSettingsField('whatsappNumberRaw', e.target.value)
              }
              className="mt-1 h-9 w-full rounded-sm border border-border-default px-3 font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-brand-charcoal">
              WhatsApp Display Number
            </label>
            <input
              type="text"
              required
              value={settingsDraft.whatsappDisplay}
              onChange={(e) =>
                updateSettingsField('whatsappDisplay', e.target.value)
              }
              className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
            />
          </div>
          <div>
            <label className="block font-semibold text-brand-charcoal">Support Email</label>
            <input
              type="email"
              required
              value={settingsDraft.supportEmail}
              onChange={(e) =>
                updateSettingsField('supportEmail', e.target.value)
              }
              className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
            />
          </div>
          <div>
            <label className="block font-semibold text-brand-charcoal">Instagram Handle</label>
            <input
              type="text"
              required
              value={settingsDraft.instagramHandle}
              onChange={(e) =>
                updateSettingsField('instagramHandle', e.target.value)
              }
              className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-brand-charcoal">Instagram Profile URL</label>
            <input
              type="url"
              required
              value={settingsDraft.instagramUrl}
              onChange={(e) =>
                updateSettingsField('instagramUrl', e.target.value)
              }
              className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-brand-charcoal">
              Flagship Store Address
            </label>
            <input
              type="text"
              required
              value={settingsDraft.storeAddress}
              onChange={(e) =>
                updateSettingsField('storeAddress', e.target.value)
              }
              className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold text-brand-charcoal">
              Top Announcement Ticker Text
            </label>
            <input
              type="text"
              required
              value={settingsDraft.tickerText}
              onChange={(e) => updateSettingsField('tickerText', e.target.value)}
              className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
            />
          </div>
          <div>
            <label className="block font-semibold text-brand-charcoal">
              Lagos Delivery Estimate
            </label>
            <input
              type="text"
              required
              value={settingsDraft.deliveryEstimateLagos}
              onChange={(e) =>
                updateSettingsField('deliveryEstimateLagos', e.target.value)
              }
              className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
            />
          </div>
          <div>
            <label className="block font-semibold text-brand-charcoal">
              Nationwide Delivery Estimate
            </label>
            <input
              type="text"
              required
              value={settingsDraft.deliveryEstimateNationwide}
              onChange={(e) =>
                updateSettingsField('deliveryEstimateNationwide', e.target.value)
              }
              className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
            />
          </div>
          <div>
            <label className="block font-semibold text-brand-charcoal">
              Short Delivery Summary
            </label>
            <input
              type="text"
              required
              value={settingsDraft.deliverySummaryShort}
              onChange={(e) =>
                updateSettingsField('deliverySummaryShort', e.target.value)
              }
              className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
            />
          </div>
          <div>
            <label className="block font-semibold text-brand-charcoal">
              Delivery Conditions Note
            </label>
            <input
              type="text"
              value={settingsDraft.deliveryConditionsNote}
              onChange={(e) =>
                updateSettingsField('deliveryConditionsNote', e.target.value)
              }
              placeholder="e.g. Any location outside Lekki costs more than ₦3,500."
              className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingSettings}
              className="h-10 rounded-sm bg-brand-terracotta px-6 text-xs font-semibold uppercase tracking-[0.1em] text-white hover:bg-brand-burnt-orange disabled:opacity-50"
            >
              {savingSettings ? 'Saving...' : 'Save Storefront Settings'}
            </button>
          </div>
        </form>
      </section>

      {zoneModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/55 p-4"
          onClick={() => setZoneModalOpen(false)}
        >
          <form
            onSubmit={handleSaveZone}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-lg border border-border-subtle bg-white p-6 text-xs shadow-lg"
          >
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h3 className="font-display text-base font-bold text-brand-charcoal">
                {editingZone ? `Edit Zone — ${editingZone.name}` : 'Add Delivery Location'}
              </h3>
              <button type="button" onClick={() => setZoneModalOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-brand-charcoal">Category / Zone Name *</label>
              <input
                type="text"
                required
                value={zoneName}
                onChange={(e) => setZoneName(e.target.value)}
                placeholder="e.g. Within Lekki"
                className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
              />
            </div>
            <div>
              <label className="block font-semibold text-brand-charcoal">Areas Covered</label>
              <textarea
                rows={3}
                value={zoneAreas}
                onChange={(e) => setZoneAreas(e.target.value)}
                placeholder="e.g. Lekki Phase 1, Oniru, Ikate, Agungi, Chevron..."
                className="mt-1 w-full rounded-sm border border-border-default p-2.5"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-brand-charcoal">Delivery Fee (₦) *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={zoneFee}
                  onChange={(e) => setZoneFee(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-sm border border-border-default px-3 tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold text-brand-charcoal">Display Order</label>
                <input
                  type="number"
                  min={0}
                  value={zoneOrder}
                  onChange={(e) => setZoneOrder(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-sm border border-border-default px-3 tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-brand-charcoal">ETA Note</label>
              <input
                type="text"
                required
                value={zoneEta}
                onChange={(e) => setZoneEta(e.target.value)}
                className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
              />
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={zoneActive}
                onChange={(e) => setZoneActive(e.target.checked)}
                className="h-4 w-4 accent-brand-terracotta"
              />
              Active at Checkout
            </label>
            <div className="flex justify-end gap-2 border-t border-border-subtle pt-3">
              <button
                type="button"
                onClick={() => setZoneModalOpen(false)}
                className="h-9 rounded-sm border border-border-default px-4 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 rounded-sm bg-brand-terracotta px-5 font-semibold text-white hover:bg-brand-burnt-orange"
              >
                Save Zone
              </button>
            </div>
          </form>
        </div>
      )}

      {pickupModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/55 p-4"
          onClick={() => setPickupModalOpen(false)}
        >
          <form
            onSubmit={handleSavePickup}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-3.5 rounded-lg border border-border-subtle bg-white p-6 text-xs shadow-lg"
          >
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h3 className="font-display text-base font-bold text-brand-charcoal">
                {editingPickup ? 'Edit Pickup Location' : 'Add Pickup Location'}
              </h3>
              <button type="button" onClick={() => setPickupModalOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-brand-charcoal">Branch Name *</label>
              <input
                type="text"
                required
                value={pickupName}
                onChange={(e) => setPickupName(e.target.value)}
                className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
              />
            </div>
            <div>
              <label className="block font-semibold text-brand-charcoal">Street Address *</label>
              <input
                type="text"
                required
                value={pickupStreet}
                onChange={(e) => setPickupStreet(e.target.value)}
                className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-brand-charcoal">City *</label>
                <input
                  type="text"
                  required
                  value={pickupCity}
                  onChange={(e) => setPickupCity(e.target.value)}
                  className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
                />
              </div>
              <div>
                <label className="block font-semibold text-brand-charcoal">State *</label>
                <input
                  type="text"
                  required
                  value={pickupState}
                  onChange={(e) => setPickupState(e.target.value)}
                  className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-brand-charcoal">Phone Contact *</label>
              <input
                type="text"
                required
                value={pickupPhone}
                onChange={(e) => setPickupPhone(e.target.value)}
                className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
              />
            </div>
            <div>
              <label className="block font-semibold text-brand-charcoal">Operating Hours *</label>
              <input
                type="text"
                required
                value={pickupHours}
                onChange={(e) => setPickupHours(e.target.value)}
                className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
              />
            </div>
            <div>
              <label className="block font-semibold text-brand-charcoal">Pickup Instructions</label>
              <textarea
                rows={2}
                value={pickupInstructions}
                onChange={(e) => setPickupInstructions(e.target.value)}
                className="mt-1 w-full rounded-sm border border-border-default p-2.5"
              />
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={pickupActive}
                onChange={(e) => setPickupActive(e.target.checked)}
                className="h-4 w-4 accent-brand-terracotta"
              />
              Active for Store Pickup
            </label>
            <div className="flex justify-end gap-2 border-t border-border-subtle pt-3">
              <button
                type="button"
                onClick={() => setPickupModalOpen(false)}
                className="h-9 rounded-sm border border-border-default px-4 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 rounded-sm bg-brand-terracotta px-5 font-semibold text-white hover:bg-brand-burnt-orange"
              >
                Save Location
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
