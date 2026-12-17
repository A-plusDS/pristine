'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Crosshair,
  Eye,
  EyeOff,
  LayoutGrid,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { StudioLookBoard } from '@/components/StudioLookBoard';
import { formatNaira } from '@/lib/pricing';
import {
  DEFAULT_STOREFRONT_CONTENT,
  resolveStorefrontContent,
  selectHeroProductPanels,
} from '@/lib/storefront-content';
import {
  AdminProduct,
  HeroPanelConfig,
  HeroPanelFraming,
  ShopLookHotspotConfig,
  StorefrontContentConfig,
  StoreSettings,
} from '@/types/commerce';

interface StorefrontEditorPanelProps {
  storeSettings: StoreSettings;
  adminProducts: AdminProduct[];
  onEditProduct?: (product: AdminProduct) => void;
  onUploadImage: (file: File) => Promise<{ ok: boolean; url?: string; error?: string }>;
  onReload: () => Promise<void>;
  showToast: (text: string, tone?: 'default' | 'success' | 'warning') => void;
}

function ImageUploadInput({
  label,
  value,
  onChange,
  onUpload,
  uploading,
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  onUpload: (file?: File | null) => void;
  uploading: boolean;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label className="block font-semibold text-brand-charcoal">{label}</label>
        <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-brand-terracotta hover:underline">
          <Upload className="h-3 w-3" />
          {uploading ? 'Uploading...' : 'Upload Image'}
          <input
            type="file"
            disabled={uploading}
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="hidden"
            onChange={(e) => {
              onUpload(e.target.files?.[0]);
              e.currentTarget.value = '';
            }}
          />
        </label>
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="https://res.cloudinary.com/... or /images/..."
        className="mt-1 h-9 w-full rounded-sm border border-border-default bg-brand-porcelain px-3 text-xs"
      />
    </div>
  );
}

export function StorefrontEditorPanel({
  storeSettings,
  adminProducts,
  onEditProduct,
  onUploadImage,
  onReload,
  showToast,
}: StorefrontEditorPanelProps) {
  const initialResolved = resolveStorefrontContent(storeSettings.storefrontContent);
  const [draft, setDraft] = useState<StorefrontContentConfig>(initialResolved);
  const [selectedPinId, setSelectedPinId] = useState<string>(
    () => initialResolved.shopTheLook.items[0]?.id ?? ''
  );
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const isDirtyRef = useRef(false);
  const lastSyncedJsonRef = useRef(JSON.stringify(initialResolved));

  const updateDraft = (
    updater:
      | StorefrontContentConfig
      | ((prev: StorefrontContentConfig) => StorefrontContentConfig)
  ) => {
    isDirtyRef.current = true;
    setIsDirty(true);
    setDraft(updater);
  };

  useEffect(() => {
    const resolved = resolveStorefrontContent(storeSettings.storefrontContent);
    const nextJson = JSON.stringify(resolved);
    if (isDirtyRef.current || nextJson === lastSyncedJsonRef.current) {
      return;
    }
    lastSyncedJsonRef.current = nextJson;
    setDraft(resolved);
    setSelectedPinId((prev) =>
      resolved.shopTheLook.items.some((item) => item.id === prev)
        ? prev
        : (resolved.shopTheLook.items[0]?.id ?? '')
    );
  }, [storeSettings.storefrontContent]);

  const activePin =
    draft.shopTheLook.items.find((item) => item.id === selectedPinId) ??
    draft.shopTheLook.items[0] ??
    null;

  const uploadWithKey = async (
    key: string,
    file: File | null | undefined,
    onSuccess: (url: string) => void
  ) => {
    if (!file) return;
    setUploadingKey(key);
    try {
      const res = await onUploadImage(file);
      if (!res.ok || !res.url) {
        showToast(res.error ?? 'Could not upload image.', 'warning');
        return;
      }
      onSuccess(res.url);
      showToast('Image uploaded cleanly', 'success');
    } finally {
      setUploadingKey(null);
    }
  };

  const updateLookItem = (
    id: string,
    patch: Partial<ShopLookHotspotConfig>
  ) => {
    updateDraft((prev) => ({
      ...prev,
      shopTheLook: {
        ...prev.shopTheLook,
        items: prev.shopTheLook.items.map((item) =>
          item.id === id ? { ...item, ...patch } : item
        ),
      },
    }));
  };

  const renumberItems = (items: ShopLookHotspotConfig[]) =>
    items.map((item, idx) => ({
      ...item,
      number: String(idx + 1).padStart(2, '0'),
    }));

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!activePin || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const rawLeft = ((e.clientX - rect.left) / rect.width) * 100;
    const rawTop = ((e.clientY - rect.top) / rect.height) * 100;
    const leftPercent = Math.round(Math.min(96, Math.max(4, rawLeft)) * 10) / 10;
    const topPercent = Math.round(Math.min(96, Math.max(4, rawTop)) * 10) / 10;

    updateLookItem(activePin.id, { topPercent, leftPercent });
  };

  const handleAddLookPiece = () => {
    if (draft.shopTheLook.items.length >= 12) {
      showToast('Maximum of 12 look pieces reached.', 'warning');
      return;
    }
    const defaultProduct = adminProducts[0];
    const nextIdx = draft.shopTheLook.items.length + 1;
    const newItem: ShopLookHotspotConfig = {
      id: `hs-${Date.now()}`,
      number: String(nextIdx).padStart(2, '0'),
      productSlug: defaultProduct?.slug ?? 'burnt-terracotta-twill-overshirt',
      slotLabel: 'Featured Piece',
      styleNote: 'Tailored essential curated by Pristine styling desk.',
      topPercent: 50,
      leftPercent: 50,
    };
    updateDraft((prev) => ({
      ...prev,
      shopTheLook: {
        ...prev.shopTheLook,
        items: renumberItems([...prev.shopTheLook.items, newItem]),
      },
    }));
    setSelectedPinId(newItem.id);
    showToast(`Added Piece ${newItem.number} — click "Save Storefront Changes" to publish`);
  };

  const handleMoveLookPiece = (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    const current = draft.shopTheLook.items;
    if (targetIdx < 0 || targetIdx >= current.length) return;
    const next = [...current];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    updateDraft((prev) => ({
      ...prev,
      shopTheLook: {
        ...prev.shopTheLook,
        items: renumberItems(next),
      },
    }));
  };

  const handleRemoveLookPiece = (id: string) => {
    const remaining = renumberItems(
      draft.shopTheLook.items.filter((item) => item.id !== id)
    );
    updateDraft((prev) => ({
      ...prev,
      shopTheLook: {
        ...prev.shopTheLook,
        items: remaining,
      },
    }));
    if (selectedPinId === id) {
      setSelectedPinId(remaining[0]?.id ?? '');
    }
  };

  const handleUpdateHeroPanel = (
    panelId: string,
    patch: Partial<HeroPanelConfig>
  ) => {
    updateDraft((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        panels: prev.hero.panels.map((p) =>
          p.id === panelId ? { ...p, ...patch } : p
        ),
      },
    }));
  };

  const handleAddHeroPanel = () => {
    if (draft.hero.panels.length >= 8) {
      showToast('Maximum of 8 hero campaign slides reached.', 'warning');
      return;
    }
    const firstCatalogProduct = adminProducts.find((p) => p.images?.[0]?.url);
    const newPanel: HeroPanelConfig = {
      id: `panel-${Date.now()}`,
      imageUrl: firstCatalogProduct?.images[0]?.url ?? '/images/hero-chocolate-apparel.jpg',
      alt: firstCatalogProduct?.title ?? 'Pristine Fashion Closet featured menswear campaign',
      framing: 'auto',
    };
    updateDraft((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        panels: [...prev.hero.panels, newPanel],
      },
    }));
  };

  const handleCurateHeroFromProducts = () => {
    const published = adminProducts.filter((p) => p.isPublished);
    const curated = selectHeroProductPanels(
      published.length > 0 ? published : adminProducts,
      3
    );
    if (curated.length === 0) {
      showToast('Upload product photos first before curating hero slides.', 'warning');
      return;
    }
    updateDraft((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        panels: curated.slice(0, 8),
      },
    }));
    showToast(`Loaded ${curated.length} live product slides — click Save to publish`, 'success');
  };

  const handleRemoveHeroPanel = (panelId: string) => {
    if (draft.hero.panels.length <= 1) {
      showToast('At least one hero image panel is required.', 'warning');
      return;
    }
    updateDraft((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        panels: prev.hero.panels.filter((p) => p.id !== panelId),
      },
    }));
  };

  const handleSaveAll = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    try {
      const normalizedDraft: StorefrontContentConfig = {
        ...draft,
        shopTheLook: {
          ...draft.shopTheLook,
          items: renumberItems(draft.shopTheLook.items),
        },
      };
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resource: 'storefront_content',
          storefrontContent: normalizedDraft,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        showToast(data.error ?? 'Could not save storefront content.', 'warning');
        return;
      }
      lastSyncedJsonRef.current = JSON.stringify(normalizedDraft);
      isDirtyRef.current = false;
      setIsDirty(false);
      setDraft(normalizedDraft);
      await onReload();
      showToast('Storefront sections saved & published live', 'success');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSaveAll} className="space-y-6">
      <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border-subtle bg-white/95 p-5 shadow-sm backdrop-blur">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-semibold text-brand-charcoal">
              Storefront Content &amp; Look Controls
            </h2>
            {isDirty && (
              <span className="rounded-full bg-status-warning-bg px-2.5 py-0.5 text-[11px] font-semibold text-status-warning">
                Unsaved edits — click Save to publish
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Edit the Hero campaign, the interactive Shop the Complete Look flat-lay &amp; pins, and the Visit Pristine boutique showcase.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              updateDraft(DEFAULT_STOREFRONT_CONTENT);
              setSelectedPinId(DEFAULT_STOREFRONT_CONTENT.shopTheLook.items[0]?.id ?? '');
              showToast('Loaded default template values (click Save to publish)');
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-border-default px-3.5 text-xs font-semibold text-brand-charcoal hover:border-brand-charcoal"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-brand-terracotta px-5 text-xs font-semibold uppercase tracking-[0.08em] text-white hover:bg-brand-burnt-orange disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Storefront Changes'}
          </button>
        </div>
      </div>

      {/* 1. Shop the Complete Look Interactive Editor */}
      <section className="rounded-md border border-border-subtle bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-brand-charcoal">
              1. Shop the Complete Look
            </h3>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Upload your styled outfit flat-lay photo, choose products for each slot, and click directly on the photo to move numbered pins.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border-default bg-surface-warm px-3 py-1.5 text-xs font-semibold text-brand-charcoal">
            <input
              type="checkbox"
              checked={draft.shopTheLook.isActive}
              onChange={(e) =>
                updateDraft((prev) => ({
                  ...prev,
                  shopTheLook: { ...prev.shopTheLook, isActive: e.target.checked },
                }))
              }
              className="h-4 w-4 accent-brand-terracotta"
            />
            {draft.shopTheLook.isActive ? (
              <span className="inline-flex items-center gap-1 text-status-success">
                <Eye className="h-3.5 w-3.5" /> Visible on Homepage
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-ink-muted">
                <EyeOff className="h-3.5 w-3.5" /> Hidden on Homepage
              </span>
            )}
          </label>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Collage Preview OR Flat-Lay Pin Placement Canvas */}
          <div className="space-y-3 text-xs lg:col-span-5">
            <div>
              <label className="block font-semibold text-brand-charcoal">
                Left Display Style
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateDraft((prev) => ({
                      ...prev,
                      shopTheLook: { ...prev.shopTheLook, layoutMode: 'collage' },
                    }))
                  }
                  className={`flex items-center justify-center gap-1.5 rounded-sm border px-2.5 py-2 text-[11px] font-semibold transition-colors ${
                    (draft.shopTheLook.layoutMode ?? 'collage') === 'collage'
                      ? 'border-brand-terracotta bg-surface-accent-subtle text-brand-terracotta'
                      : 'border-border-default bg-white text-brand-charcoal hover:border-brand-charcoal'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                  Studio Outfit Board
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateDraft((prev) => ({
                      ...prev,
                      shopTheLook: { ...prev.shopTheLook, layoutMode: 'flatlay' },
                    }))
                  }
                  className={`flex items-center justify-center gap-1.5 rounded-sm border px-2.5 py-2 text-[11px] font-semibold transition-colors ${
                    draft.shopTheLook.layoutMode === 'flatlay'
                      ? 'border-brand-terracotta bg-surface-accent-subtle text-brand-terracotta'
                      : 'border-border-default bg-white text-brand-charcoal hover:border-brand-charcoal'
                  }`}
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  Single Outfit Photo (Pins)
                </button>
              </div>
            </div>

            {(draft.shopTheLook.layoutMode ?? 'collage') === 'collage' ? (
              <div className="space-y-2">
                <p className="text-[11px] text-ink-secondary">
                  Editorial flat-lay preview — each numbered piece pulls its real photo automatically from its linked product on the right. Click{' '}
                  <strong>Edit Product Photo</strong> on any piece card to swap its picture.
                </p>
                <StudioLookBoard
                  compact
                  items={draft.shopTheLook.items.map((item) => {
                    const linkedProduct = adminProducts.find((p) => p.slug === item.productSlug);
                    return {
                      id: item.id,
                      number: item.number,
                      label: item.slotLabel,
                      imageUrl: linkedProduct?.images[0]?.url,
                      alt: linkedProduct?.title ?? item.slotLabel,
                    };
                  })}
                  activeId={activePin?.id ?? ''}
                  onSelect={setSelectedPinId}
                />
              </div>
            ) : (
              <>
                <ImageUploadInput
                  label="Main Outfit Flat-Lay Photo (Left Side)"
                  value={draft.shopTheLook.imageUrl}
                  onChange={(url) =>
                    updateDraft((prev) => ({
                      ...prev,
                      shopTheLook: { ...prev.shopTheLook, imageUrl: url },
                    }))
                  }
                  onUpload={(file) =>
                    uploadWithKey('look-image', file, (url) =>
                      updateDraft((prev) => ({
                        ...prev,
                        shopTheLook: { ...prev.shopTheLook, imageUrl: url },
                      }))
                    )
                  }
                  uploading={uploadingKey === 'look-image'}
                />
                <p className="text-[11px] text-ink-muted">
                  Use this mode only when uploading one staged outfit photo showing multiple items together.
                </p>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1 font-semibold text-brand-charcoal">
                      <Crosshair className="h-3.5 w-3.5 text-brand-terracotta" />
                      {activePin
                        ? `Click anywhere on image to place Pin ${activePin.number} (${activePin.slotLabel})`
                        : 'Add a piece to place pins'}
                    </span>
                  </div>
                  <div
                    ref={canvasRef}
                    onClick={handleCanvasClick}
                    className="relative aspect-[3/4] w-full cursor-crosshair overflow-hidden rounded-sm border border-border-default bg-[#F7F3EC] select-none"
                  >
                    <img
                      src={draft.shopTheLook.imageUrl}
                      alt={draft.shopTheLook.imageAlt}
                      className="h-full w-full object-cover object-center"
                    />
                    {draft.shopTheLook.items.map((item) => {
                      const isSelected = activePin?.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPinId(item.id);
                          }}
                          style={{ top: `${item.topPercent}%`, left: `${item.leftPercent}%` }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold tabular-nums shadow-md transition-transform ${
                            isSelected
                              ? 'scale-115 bg-brand-terracotta text-white ring-2 ring-white'
                              : 'bg-white/95 text-brand-charcoal ring-1 ring-black/20 hover:scale-105'
                          }`}
                        >
                          {item.number}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-brand-charcoal">Eyebrow</label>
                <input
                  type="text"
                  value={draft.shopTheLook.eyebrow}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      shopTheLook: { ...prev.shopTheLook, eyebrow: e.target.value },
                    }))
                  }
                  className="mt-1 h-9 w-full rounded-sm border border-border-default bg-brand-porcelain px-3"
                />
              </div>
              <div>
                <label className="block font-semibold text-brand-charcoal">Heading</label>
                <input
                  type="text"
                  value={draft.shopTheLook.heading}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      shopTheLook: { ...prev.shopTheLook, heading: e.target.value },
                    }))
                  }
                  className="mt-1 h-9 w-full rounded-sm border border-border-default bg-brand-porcelain px-3"
                />
              </div>
              <div>
                <label className="block font-semibold text-brand-charcoal">Button Label</label>
                <input
                  type="text"
                  value={draft.shopTheLook.ctaLabel}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      shopTheLook: { ...prev.shopTheLook, ctaLabel: e.target.value },
                    }))
                  }
                  className="mt-1 h-9 w-full rounded-sm border border-border-default bg-brand-porcelain px-3"
                />
              </div>
              <div>
                <label className="block font-semibold text-brand-charcoal">Button Route</label>
                <input
                  type="text"
                  value={draft.shopTheLook.ctaHref}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      shopTheLook: { ...prev.shopTheLook, ctaHref: e.target.value },
                    }))
                  }
                  className="mt-1 h-9 w-full rounded-sm border border-border-default bg-brand-porcelain px-3"
                />
              </div>
            </div>
          </div>

          {/* Right: Pinned Pieces Editor */}
          <div className="space-y-3 text-xs lg:col-span-7">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-brand-charcoal">
                Pinned Look Pieces ({draft.shopTheLook.items.length}/12)
              </p>
              <button
                type="button"
                onClick={handleAddLookPiece}
                className="inline-flex h-8 items-center gap-1 rounded-sm bg-brand-charcoal px-3 text-[11px] font-semibold text-white hover:bg-brand-terracotta"
              >
                <Plus className="h-3.5 w-3.5" /> Add Piece
              </button>
            </div>

            {draft.shopTheLook.items.length === 0 ? (
              <div className="rounded-sm border border-dashed border-border-default p-6 text-center text-ink-muted">
                No pieces added yet. Click &ldquo;Add Piece&rdquo; to link products onto the look photo.
              </div>
            ) : (
              <div className="max-h-[680px] space-y-2.5 overflow-y-auto pr-1">
                {draft.shopTheLook.items.map((item, idx) => {
                  const isSelected = activePin?.id === item.id;
                  const linkedProduct = adminProducts.find((p) => p.slug === item.productSlug);
                  const thumbUrl = linkedProduct?.images[0]?.url;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedPinId(item.id)}
                      className={`cursor-pointer rounded-sm border p-3.5 transition-colors ${
                        isSelected
                          ? 'border-brand-terracotta bg-[#FDFBF7]'
                          : 'border-border-subtle bg-white hover:border-border-default'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold tabular-nums ${
                              isSelected
                                ? 'bg-brand-terracotta text-white'
                                : 'bg-surface-warm text-brand-charcoal'
                            }`}
                          >
                            {item.number}
                          </span>
                          {thumbUrl && (
                            <img
                              src={thumbUrl}
                              alt={linkedProduct?.title ?? item.slotLabel}
                              className="h-9 w-8 shrink-0 rounded-xs border border-border-subtle object-cover object-top"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate font-semibold text-brand-charcoal">
                                {item.slotLabel || 'Piece'}
                              </span>
                              {linkedProduct && (
                                <span className="text-[11px] font-semibold text-brand-burnt-orange tabular-nums">
                                  {linkedProduct.isPriceVisible
                                    ? formatNaira(linkedProduct.salePrice ?? linkedProduct.basePrice)
                                    : 'Price on Request'}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-ink-muted tabular-nums">
                              {(draft.shopTheLook.layoutMode ?? 'collage') === 'collage'
                                ? `Matched to Tile ${item.number} on the left`
                                : `Pin: ${item.topPercent}% top · ${item.leftPercent}% left`}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {linkedProduct && onEditProduct && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditProduct(linkedProduct);
                              }}
                              className="inline-flex h-7 items-center gap-1 rounded-xs border border-border-default bg-white px-2 text-[10.5px] font-semibold text-brand-charcoal hover:border-brand-terracotta hover:text-brand-terracotta"
                            >
                              <Pencil className="h-3 w-3" /> Edit Product Photo
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveLookPiece(idx, -1);
                            }}
                            aria-label="Move up"
                            className="flex h-7 w-7 items-center justify-center rounded-xs border border-border-default disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === draft.shopTheLook.items.length - 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveLookPiece(idx, 1);
                            }}
                            aria-label="Move down"
                            className="flex h-7 w-7 items-center justify-center rounded-xs border border-border-default disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveLookPiece(item.id);
                            }}
                            aria-label="Remove piece"
                            className="flex h-7 w-7 items-center justify-center rounded-xs border border-border-default text-ink-muted hover:border-status-error hover:text-status-error"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div>
                          <label className="block text-[11px] font-medium text-ink-secondary">
                            Linked Store Product
                          </label>
                          <select
                            value={item.productSlug}
                            onChange={(e) =>
                              updateLookItem(item.id, { productSlug: e.target.value })
                            }
                            className="mt-1 h-9 w-full rounded-sm border border-border-default bg-white px-2.5"
                          >
                            {!linkedProduct && (
                              <option value={item.productSlug}>
                                {item.productSlug} (not in catalog)
                              </option>
                            )}
                            {adminProducts.map((prod) => (
                              <option key={prod.id} value={prod.slug}>
                                {prod.title} ({prod.isPublished ? 'Live' : 'Draft'})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-ink-secondary">
                            Slot Label (e.g. Shirt, Sneakers)
                          </label>
                          <input
                            type="text"
                            value={item.slotLabel}
                            onChange={(e) =>
                              updateLookItem(item.id, { slotLabel: e.target.value })
                            }
                            className="mt-1 h-9 w-full rounded-sm border border-border-default bg-white px-2.5"
                          />
                        </div>
                      </div>

                      <div className="mt-2">
                        <label className="block text-[11px] font-medium text-ink-secondary">
                          Styling Note
                        </label>
                        <input
                          type="text"
                          value={item.styleNote}
                          onChange={(e) =>
                            updateLookItem(item.id, { styleNote: e.target.value })
                          }
                          className="mt-1 h-9 w-full rounded-sm border border-border-default bg-white px-2.5"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. Hero Section & 3. Visit Pristine Boutique */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-md border border-border-subtle bg-white p-5 text-xs sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
            <div>
              <h3 className="font-display text-base font-semibold text-brand-charcoal">
                2. Homepage Hero Section
              </h3>
              <p className="text-ink-secondary">
                Edit hero headline, subtitle, call-to-action button, and gliding campaign images.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCurateHeroFromProducts}
                className="inline-flex h-8 items-center gap-1 rounded-sm border border-brand-terracotta/40 bg-surface-accent-subtle/60 px-2.5 font-semibold text-brand-burnt-orange hover:border-brand-terracotta hover:bg-brand-terracotta hover:text-white"
              >
                Auto-Pick From Products
              </button>
              <button
                type="button"
                onClick={handleAddHeroPanel}
                className="inline-flex h-8 items-center gap-1 rounded-sm border border-border-default px-2.5 font-semibold hover:border-brand-terracotta hover:text-brand-terracotta"
              >
                <Plus className="h-3.5 w-3.5" /> Add Slide
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-brand-charcoal">Hero Headline</label>
              <input
                type="text"
                value={draft.hero.headline}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, headline: e.target.value },
                  }))
                }
                className="mt-1 h-9 w-full rounded-sm border border-border-default bg-brand-porcelain px-3"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-brand-charcoal">Hero Subtext</label>
              <textarea
                rows={2}
                value={draft.hero.subtext}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, subtext: e.target.value },
                  }))
                }
                className="mt-1 w-full rounded-sm border border-border-default bg-brand-porcelain p-2.5"
              />
            </div>
            <div>
              <label className="block font-semibold text-brand-charcoal">CTA Label</label>
              <input
                type="text"
                value={draft.hero.ctaLabel}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, ctaLabel: e.target.value },
                  }))
                }
                className="mt-1 h-9 w-full rounded-sm border border-border-default bg-brand-porcelain px-3"
              />
            </div>
            <div>
              <label className="block font-semibold text-brand-charcoal">CTA Link</label>
              <input
                type="text"
                value={draft.hero.ctaHref}
                onChange={(e) =>
                  updateDraft((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, ctaHref: e.target.value },
                  }))
                }
                className="mt-1 h-9 w-full rounded-sm border border-border-default bg-brand-porcelain px-3"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-border-subtle pt-3">
            <div className="rounded-sm border border-brand-terracotta/25 bg-surface-accent-subtle/50 p-3 text-[11px] leading-relaxed text-ink-secondary">
              <p className="font-semibold text-brand-burnt-orange">
                What Hero Images Work Best (Smart Auto-Fit Built In)
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                <li>
                  <strong>Best photos:</strong> Clean studio or street-style shots (portrait{' '}
                  <code>3:4</code>/<code>4:5</code> or wide <code>16:9</code>, at least 1000px wide)
                  with <strong>no text stamped on the photo</strong>.
                </li>
                <li>
                  <strong>Adaptable ribbon:</strong> Portrait product shots automatically form
                  vertical editorial columns; wide banners span horizontally.
                </li>
                <li>
                  <strong>Have a tightly cropped item (sneaker, belt, cap)?</strong> Switch its{' '}
                  <em>Framing</em> to <strong>Full Photo (No Crop)</strong> so nothing gets cut
                  off.
                </li>
              </ul>
            </div>

            <p className="font-semibold text-brand-charcoal">
              Campaign Ribbon Slides ({draft.hero.panels.length}/8)
            </p>
            {draft.hero.panels.map((panel, idx) => (
              <div
                key={panel.id}
                className="flex flex-col gap-3 rounded-sm border border-border-subtle bg-surface-warm/40 p-3 sm:flex-row sm:items-start"
              >
                <img
                  src={panel.imageUrl}
                  alt={panel.alt}
                  className="h-24 w-28 shrink-0 rounded-xs border border-border-subtle bg-[#1D110B] object-cover object-top"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <ImageUploadInput
                    label={`Slide ${idx + 1} Image`}
                    value={panel.imageUrl}
                    onChange={(url) => handleUpdateHeroPanel(panel.id, { imageUrl: url })}
                    onUpload={(file) =>
                      uploadWithKey(`hero-${panel.id}`, file, (url) =>
                        handleUpdateHeroPanel(panel.id, { imageUrl: url })
                      )
                    }
                    uploading={uploadingKey === `hero-${panel.id}`}
                  />

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                        Or Pick Live Product Photo
                      </label>
                      <select
                        value=""
                        onChange={(e) => {
                          const prod = adminProducts.find((p) => p.id === e.target.value);
                          const imgUrl = prod?.images[0]?.url;
                          if (prod && imgUrl) {
                            handleUpdateHeroPanel(panel.id, {
                              imageUrl: imgUrl,
                              alt: prod.title,
                            });
                          }
                        }}
                        className="mt-1 h-8 w-full rounded-sm border border-border-default bg-white px-2 text-[11px]"
                      >
                        <option value="">Choose a product photo...</option>
                        {adminProducts
                          .filter((p) => p.images[0]?.url)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.title}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                        Slide Framing
                      </label>
                      <select
                        value={panel.framing ?? 'auto'}
                        onChange={(e) =>
                          handleUpdateHeroPanel(panel.id, {
                            framing: e.target.value as HeroPanelFraming,
                          })
                        }
                        className="mt-1 h-8 w-full rounded-sm border border-border-default bg-white px-2 text-[11px]"
                      >
                        <option value="auto">Auto (Smart Fit by Photo Ratio)</option>
                        <option value="cover">Editorial Crop (Edge-to-Edge Fill)</option>
                        <option value="contain">Full Photo (No Crop + Blurred Backdrop)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={panel.alt}
                      onChange={(e) => handleUpdateHeroPanel(panel.id, { alt: e.target.value })}
                      placeholder="Image alt description"
                      className="h-8 flex-1 rounded-sm border border-border-default bg-white px-2.5"
                    />
                    {draft.hero.panels.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveHeroPanel(panel.id)}
                        aria-label={`Remove slide ${idx + 1}`}
                        className="flex h-8 w-8 items-center justify-center rounded-xs border border-border-default text-ink-muted hover:border-status-error hover:text-status-error"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4 rounded-md border border-border-subtle bg-white p-5 text-xs sm:p-6 lg:col-span-5">
          <div className="border-b border-border-subtle pb-3">
            <h3 className="font-display text-base font-semibold text-brand-charcoal">
              3. Visit Pristine Boutique Section
            </h3>
            <p className="text-ink-secondary">
              Customize your physical storefront showcase image and copy.
            </p>
          </div>

          <div className="overflow-hidden rounded-sm border border-border-subtle bg-[#ECE4D8]">
            <img
              src={draft.boutique.imageUrl}
              alt={draft.boutique.imageAlt}
              className="aspect-[16/10] w-full object-cover"
            />
          </div>

          <ImageUploadInput
            label="Boutique Photo"
            value={draft.boutique.imageUrl}
            onChange={(url) =>
              updateDraft((prev) => ({
                ...prev,
                boutique: { ...prev.boutique, imageUrl: url },
              }))
            }
            onUpload={(file) =>
              uploadWithKey('boutique-image', file, (url) =>
                updateDraft((prev) => ({
                  ...prev,
                  boutique: { ...prev.boutique, imageUrl: url },
                }))
              )
            }
            uploading={uploadingKey === 'boutique-image'}
          />

          <div>
            <label className="block font-semibold text-brand-charcoal">Eyebrow</label>
            <input
              type="text"
              value={draft.boutique.eyebrow}
              onChange={(e) =>
                updateDraft((prev) => ({
                  ...prev,
                  boutique: { ...prev.boutique, eyebrow: e.target.value },
                }))
              }
              className="mt-1 h-9 w-full rounded-sm border border-border-default bg-brand-porcelain px-3"
            />
          </div>
          <div>
            <label className="block font-semibold text-brand-charcoal">Headline</label>
            <input
              type="text"
              value={draft.boutique.headline}
              onChange={(e) =>
                updateDraft((prev) => ({
                  ...prev,
                  boutique: { ...prev.boutique, headline: e.target.value },
                }))
              }
              className="mt-1 h-9 w-full rounded-sm border border-border-default bg-brand-porcelain px-3"
            />
          </div>
          <div>
            <label className="block font-semibold text-brand-charcoal">Description</label>
            <textarea
              rows={3}
              value={draft.boutique.description}
              onChange={(e) =>
                updateDraft((prev) => ({
                  ...prev,
                  boutique: { ...prev.boutique, description: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-sm border border-border-default bg-brand-porcelain p-2.5"
            />
          </div>
        </section>
      </div>
    </form>
  );
}
