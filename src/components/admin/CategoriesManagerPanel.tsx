'use client';

import React, { useState } from 'react';
import { Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { PLACEHOLDER_CATALOG_IMAGE } from '@/data/catalog';
import { AdminProduct, Category, Collection } from '@/types/commerce';

interface CategoriesManagerPanelProps {
  categories: Category[];
  collections: Collection[];
  adminProducts: AdminProduct[];
  isSuperAdmin: boolean;
  onUploadImage: (file: File) => Promise<{ ok: boolean; url?: string; error?: string }>;
  onReload: () => Promise<void>;
  showToast: (text: string, tone?: 'default' | 'success' | 'warning') => void;
}

export function CategoriesManagerPanel({
  categories,
  collections,
  adminProducts,
  isSuperAdmin,
  onUploadImage,
  onReload,
  showToast,
}: CategoriesManagerPanelProps) {
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [creatingCategory, setCreatingCategory] = useState(false);

  const [catName, setCatName] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catSubs, setCatSubs] = useState('');
  const [catSizes, setCatSizes] = useState('S, M, L, XL, XXL');
  const [catImageUrl, setCatImageUrl] = useState('/images/prod-set-terracotta.jpg');
  const [catOrder, setCatOrder] = useState(1);
  const [catActive, setCatActive] = useState(true);
  const [catSaving, setCatSaving] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  const [editingCol, setEditingCol] = useState<Collection | null>(null);
  const [colName, setColName] = useState('');
  const [colDesc, setColDesc] = useState('');
  const [colBannerUrl, setColBannerUrl] = useState('');
  const [colFeatured, setColFeatured] = useState(false);

  const openCreateCategory = () => {
    setEditingCategory(null);
    setCreatingCategory(true);
    setCatName('');
    setCatDescription('');
    setCatSubs('');
    setCatSizes('S, M, L, XL, XXL');
    setCatImageUrl('/images/prod-set-terracotta.jpg');
    setCatOrder(categories.length + 1);
    setCatActive(true);
    setCatError(null);
  };

  const openEditCategory = (cat: Category) => {
    setCreatingCategory(false);
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatDescription(cat.description);
    setCatSubs(cat.subCategories.join(', '));
    setCatSizes(cat.sizeScale.join(', '));
    setCatImageUrl(cat.imageUrl);
    setCatOrder(cat.displayOrder);
    setCatActive(cat.isActive);
    setCatError(null);
  };

  const handleUploadCoverImage = async (
    file: File | null | undefined,
    onSuccess: (url: string) => void,
    toastLabel: string
  ) => {
    if (!file) return;
    const res = await onUploadImage(file);
    if (!res.ok || !res.url) {
      const msg = res.error ?? 'Could not upload image.';
      setCatError(msg);
      showToast(msg, 'warning');
      return;
    }
    onSuccess(res.url);
    showToast(toastLabel, 'success');
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatError(null);
    if (!catName.trim()) {
      setCatError('Category name is required.');
      return;
    }

    const subCategories = catSubs
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const sizeScale = catSizes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setCatSaving(true);
    try {
      const isCreate = creatingCategory && !editingCategory;
      const res = await fetch('/api/admin/categories', {
        method: isCreate ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isCreate
            ? {
                name: catName.trim(),
                description: catDescription.trim(),
                subCategories,
                sizeScale,
                imageUrl: catImageUrl.trim() || '/images/prod-set-terracotta.jpg',
                displayOrder: Number(catOrder) || 0,
                isActive: catActive,
              }
            : {
                target: 'category',
                id: editingCategory!.id,
                name: catName.trim(),
                description: catDescription.trim(),
                subCategories,
                sizeScale,
                imageUrl: catImageUrl.trim() || '/images/prod-set-terracotta.jpg',
                displayOrder: Number(catOrder) || 0,
                isActive: catActive,
              }
        ),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setCatError(data.error ?? 'Could not save category.');
        return;
      }
      setCreatingCategory(false);
      setEditingCategory(null);
      await onReload();
      showToast(isCreate ? 'Category created' : 'Category updated', 'success');
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    const res = await fetch('/api/admin/categories', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: cat.id }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      showToast(data.error ?? 'Could not delete category.', 'warning');
      return;
    }
    await onReload();
    showToast(`Deleted "${cat.name}"`);
  };

  const handleSaveCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCol) return;
    const res = await fetch('/api/admin/categories', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target: 'collection',
        id: editingCol.id,
        name: colName.trim(),
        description: colDesc.trim(),
        bannerUrl: colBannerUrl.trim() || null,
        isFeatured: colFeatured,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      showToast(data.error ?? 'Could not update collection.', 'warning');
      return;
    }
    setEditingCol(null);
    await onReload();
    showToast('Collection updated', 'success');
  };

  return (
    <div className="space-y-8">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-brand-charcoal">
              Product Categories ({categories.length})
            </h2>
            <p className="text-xs text-ink-secondary">
              Add new categories or customize sub-categories, size scales, and cover imagery.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateCategory}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-brand-terracotta px-3.5 text-xs font-semibold text-white hover:bg-brand-burnt-orange"
          >
            <Plus className="h-3.5 w-3.5" /> Add Category
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => {
            const count = adminProducts.filter((p) => p.categorySlug === cat.slug).length;
            return (
              <div
                key={cat.id}
                className="flex flex-col overflow-hidden rounded-md border border-border-subtle bg-white"
              >
                <div className="relative">
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    className={`h-32 w-full object-cover ${
                      cat.slug === 'footwear' || cat.slug === 'accessories'
                        ? 'object-center'
                        : 'object-top'
                    }`}
                  />
                  {!cat.isActive && (
                    <span className="absolute top-2 left-2 rounded-xs bg-brand-charcoal/85 px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
                      Hidden
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-brand-charcoal">{cat.name}</h3>
                      <span className="shrink-0 rounded-full bg-surface-warm px-2 py-0.5 text-[11px] font-semibold">
                        {count} {count === 1 ? 'item' : 'items'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">
                      Sub-tags: {cat.subCategories.join(', ') || 'None'}
                    </p>
                    <p className="mt-1.5 text-[11px] text-ink-muted">
                      Sizes: {cat.sizeScale.join(' · ') || 'Custom'}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-border-subtle pt-2.5">
                    <button
                      type="button"
                      onClick={() => openEditCategory(cat)}
                      className="inline-flex h-7 items-center gap-1 rounded-xs border border-border-default px-2.5 text-[11px] font-medium hover:border-brand-terracotta hover:text-brand-terracotta"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                    {isSuperAdmin && count === 0 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        aria-label={`Delete ${cat.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-xs border border-border-default text-ink-muted hover:border-status-error hover:text-status-error"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="font-display text-lg font-semibold text-brand-charcoal">
          Curated Collections ({collections.length})
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {collections.map((col) => {
            const linkedProducts = adminProducts.filter((p) => p.collections.includes(col.slug));
            const count = linkedProducts.length;
            const coverUrl =
              col.bannerUrl ||
              linkedProducts[0]?.images[0]?.url ||
              PLACEHOLDER_CATALOG_IMAGE;
            return (
              <div
                key={col.id}
                className="flex flex-col overflow-hidden rounded-md border border-border-subtle bg-white"
              >
                <div className="relative">
                  <img
                    src={coverUrl}
                    alt={col.name}
                    className="h-32 w-full object-cover object-top"
                  />
                  {col.isFeatured && (
                    <span className="absolute top-2 left-2 rounded-xs bg-brand-charcoal/85 px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
                      Featured
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-brand-charcoal">{col.name}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCol(col);
                          setColName(col.name);
                          setColDesc(col.description);
                          setColBannerUrl(col.bannerUrl ?? coverUrl);
                          setColFeatured(col.isFeatured);
                        }}
                        aria-label={`Edit ${col.name}`}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xs border border-border-default hover:border-brand-terracotta hover:text-brand-terracotta"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">{col.description}</p>
                  </div>
                  <p className="mt-3 text-xs font-semibold text-brand-burnt-orange">
                    {count} linked {count === 1 ? 'product' : 'products'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {(creatingCategory || editingCategory) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/55 p-4"
          onClick={() => {
            setCreatingCategory(false);
            setEditingCategory(null);
          }}
        >
          <form
            onSubmit={handleSaveCategory}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg space-y-4 rounded-lg border border-border-subtle bg-white p-6 text-xs shadow-lg"
          >
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h3 className="font-display text-base font-bold text-brand-charcoal">
                {creatingCategory ? 'Add Category' : `Edit Category — ${editingCategory?.name}`}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCreatingCategory(false);
                  setEditingCategory(null);
                }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block font-semibold text-brand-charcoal">Category Name *</label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
                />
              </div>
              <div>
                <label className="block font-semibold text-brand-charcoal">Display Order</label>
                <input
                  type="number"
                  min={0}
                  value={catOrder}
                  onChange={(e) => setCatOrder(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-sm border border-border-default px-3 tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-brand-charcoal">Description</label>
              <textarea
                rows={2}
                value={catDescription}
                onChange={(e) => setCatDescription(e.target.value)}
                className="mt-1 w-full rounded-sm border border-border-default p-2.5"
              />
            </div>

            <div>
              <label className="block font-semibold text-brand-charcoal">
                Sub-Categories (comma-separated)
              </label>
              <input
                type="text"
                value={catSubs}
                onChange={(e) => setCatSubs(e.target.value)}
                placeholder="e.g. Shirts & T-shirts, Polos & Singlets"
                className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
              />
            </div>

            <div>
              <label className="block font-semibold text-brand-charcoal">
                Default Size Scale (comma-separated)
              </label>
              <input
                type="text"
                value={catSizes}
                onChange={(e) => setCatSizes(e.target.value)}
                placeholder="e.g. S, M, L, XL, XXL"
                className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block font-semibold text-brand-charcoal">Cover Image URL</label>
                <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-brand-terracotta hover:underline">
                  <Upload className="h-3 w-3" /> Upload Image
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="hidden"
                    onChange={(e) => {
                      handleUploadCoverImage(
                        e.target.files?.[0],
                        setCatImageUrl,
                        'Category image uploaded'
                      );
                      e.currentTarget.value = '';
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={catImageUrl}
                onChange={(e) => setCatImageUrl(e.target.value)}
                className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block font-semibold text-brand-charcoal">Cover Image URL</label>
                <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-brand-terracotta hover:underline">
                  <Upload className="h-3 w-3" /> Upload Image
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="hidden"
                    onChange={(e) => {
                      handleUploadCoverImage(
                        e.target.files?.[0],
                        setColBannerUrl,
                        'Collection cover uploaded'
                      );
                      e.currentTarget.value = '';
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={colBannerUrl}
                onChange={(e) => setColBannerUrl(e.target.value)}
                className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
              />
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={catActive}
                onChange={(e) => setCatActive(e.target.checked)}
                className="h-4 w-4 accent-brand-terracotta"
              />
              Visible on Storefront
            </label>

            {catError && <p className="text-status-error">{catError}</p>}

            <div className="flex justify-end gap-2 border-t border-border-subtle pt-3">
              <button
                type="button"
                onClick={() => {
                  setCreatingCategory(false);
                  setEditingCategory(null);
                }}
                className="h-9 rounded-sm border border-border-default px-4 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={catSaving}
                className="h-9 rounded-sm bg-brand-terracotta px-5 font-semibold text-white hover:bg-brand-burnt-orange disabled:opacity-50"
              >
                {catSaving ? 'Saving...' : 'Save Category'}
              </button>
            </div>
          </form>
        </div>
      )}

      {editingCol && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/55 p-4"
          onClick={() => setEditingCol(null)}
        >
          <form
            onSubmit={handleSaveCollection}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-lg border border-border-subtle bg-white p-6 text-xs shadow-lg"
          >
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h3 className="font-display text-base font-bold text-brand-charcoal">
                Edit Collection
              </h3>
              <button type="button" onClick={() => setEditingCol(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-brand-charcoal">Collection Name</label>
              <input
                type="text"
                required
                value={colName}
                onChange={(e) => setColName(e.target.value)}
                className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
              />
            </div>
            <div>
              <label className="block font-semibold text-brand-charcoal">Description</label>
              <textarea
                rows={2}
                value={colDesc}
                onChange={(e) => setColDesc(e.target.value)}
                className="mt-1 w-full rounded-sm border border-border-default p-2.5"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="block font-semibold text-brand-charcoal">Cover Image URL</label>
                <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-brand-terracotta hover:underline">
                  <Upload className="h-3 w-3" /> Upload Image
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="hidden"
                    onChange={(e) => {
                      handleUploadCoverImage(
                        e.target.files?.[0],
                        setColBannerUrl,
                        'Collection cover uploaded'
                      );
                      e.currentTarget.value = '';
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={colBannerUrl}
                onChange={(e) => setColBannerUrl(e.target.value)}
                className="mt-1 h-9 w-full rounded-sm border border-border-default px-3"
              />
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={colFeatured}
                onChange={(e) => setColFeatured(e.target.checked)}
                className="h-4 w-4 accent-brand-terracotta"
              />
              Featured Collection
            </label>
            <div className="flex justify-end gap-2 border-t border-border-subtle pt-3">
              <button
                type="button"
                onClick={() => setEditingCol(null)}
                className="h-9 rounded-sm border border-border-default px-4 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 rounded-sm bg-brand-terracotta px-5 font-semibold text-white hover:bg-brand-burnt-orange"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
