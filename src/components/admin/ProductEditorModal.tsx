'use client';

import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, Eye, EyeOff, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { PristineInlineLoader } from '@/components/PristineLoader';
import { CATEGORIES, COLLECTIONS } from '@/data/catalog';
import {
  AdminProduct,
  Brand,
  CategorySlug,
  CollectionSlug,
  normalizeBrandName,
  ProductImage,
  ProductVariant,
} from '@/types/commerce';

const SAMPLE_IMAGE_OPTIONS = [
  { label: 'Terracotta Bag & Linen Shirt Still-Life', url: '/images/hero-mobile-bag-campaign.jpg' },
  { label: 'Complete Outfit Flat-Lay', url: '/images/prod-flatlay-outfit.jpg' },
  { label: 'Cuban Linen Shirt (Hanger)', url: '/images/prod-shirt-cuban.jpg' },
  { label: 'Folded Polos & Tees', url: '/images/prod-polo-stack.jpg' },
  { label: 'Porcelain Leather Sneakers', url: '/images/prod-footwear-sneakers.jpg' },
  { label: 'Leather Accessories Flat-Lay', url: '/images/prod-accessories-flatlay.jpg' },
  { label: 'Organic Cotton Underwear', url: '/images/prod-underwear-pack.jpg' },
  { label: 'Terracotta Linen Set', url: '/images/prod-set-terracotta.jpg' },
  { label: 'Charcoal Two-Piece Set', url: '/images/prod-set-charcoal.jpg' },
  { label: 'Charcoal Pleated Trousers', url: '/images/prod-trousers-charcoal.jpg' },
  { label: 'Burnt Terracotta Overshirt', url: '/images/prod-outerwear-jacket.jpg' },
  { label: 'Stone Studio Tracksuit', url: '/images/prod-tracksuit-stone.jpg' },
];

const SUGGESTED_TAGS = [
  'New Arrival',
  'Bestseller',
  'Casual',
  'Formal',
  'Summer',
  'Streetwear',
  'Evening',
  'Minimal',
  'Tailored',
];

interface ProductEditorModalProps {
  initialProduct: AdminProduct | null;
  brands: Brand[];
  onCreateBrand: (name: string) => Promise<{ ok: boolean; brand?: Brand; error?: string }>;
  onUploadImage: (file: File) => Promise<{ ok: boolean; url?: string; error?: string }>;
  onClose: () => void;
  onSave: (product: AdminProduct) => Promise<boolean>;
}

export function ProductEditorModal({
  initialProduct,
  brands,
  onCreateBrand,
  onUploadImage,
  onClose,
  onSave,
}: ProductEditorModalProps) {
  const isEditing = Boolean(initialProduct);

  const [title, setTitle] = useState(initialProduct?.title ?? '');
  const [brandId, setBrandId] = useState<string>(
    initialProduct?.brandId ?? brands.find((b) => b.isActive)?.id ?? brands[0]?.id ?? ''
  );
  const [brandDropdownOpen, setBrandDropdownOpen] = useState(false);
  const [brandSearch, setBrandSearch] = useState('');
  const [brandError, setBrandError] = useState<string | null>(null);

  const [categorySlug, setCategorySlug] = useState<CategorySlug>(
    initialProduct?.categorySlug ?? 'sets-coords'
  );
  const [subCategory, setSubCategory] = useState(
    initialProduct?.subCategory ?? 'Matching Sets'
  );
  const [collections, setCollections] = useState<CollectionSlug[]>(
    initialProduct?.collections ?? ['new-arrivals']
  );
  const [tags, setTags] = useState<string[]>(initialProduct?.tags ?? []);
  const [customTagInput, setCustomTagInput] = useState('');

  const [description, setDescription] = useState(initialProduct?.description ?? '');
  const [detailsMaterial, setDetailsMaterial] = useState(
    initialProduct?.detailsMaterial ?? '100% Cotton · Tailored contemporary fit'
  );
  const [careInstructions, setCareInstructions] = useState(
    initialProduct?.careInstructions ?? 'Cold gentle wash. Line dry.'
  );
  const [basePrice, setBasePrice] = useState<number>(initialProduct?.basePrice ?? 35000);
  const [salePrice, setSalePrice] = useState<string>(
    initialProduct?.salePrice ? String(initialProduct.salePrice) : ''
  );
  const [isPriceVisible, setIsPriceVisible] = useState<boolean>(
    initialProduct?.isPriceVisible ?? true
  );
  const [isPublished, setIsPublished] = useState<boolean>(initialProduct?.isPublished ?? true);
  const [isFeatured, setIsFeatured] = useState<boolean>(initialProduct?.isFeatured ?? false);
  const [badge, setBadge] = useState<string>(initialProduct?.badge ?? '');
  const [images, setImages] = useState<ProductImage[]>(
    initialProduct?.images?.length
      ? initialProduct.images
      : [
          {
            id: `img-${Date.now()}`,
            url: '/images/prod-shirt-cuban.jpg',
            alt: initialProduct?.title ?? 'Product image',
            isPrimary: true,
          },
        ]
  );
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [hasDemoVideo, setHasDemoVideo] = useState<boolean>(
    initialProduct?.hasDemoVideo ?? false
  );
  const [videoUrl, setVideoUrl] = useState<string>(initialProduct?.videoUrl ?? '');
  const [saving, setSaving] = useState(false);

  const [variants, setVariants] = useState<ProductVariant[]>(
    initialProduct?.variants ?? [
      {
        id: `v-${Date.now()}-m`,
        sku: `PRF-NEW-M`,
        size: 'M',
        colorName: 'Terracotta',
        colorHex: '#C05621',
        stockQuantity: 5,
        lowStockThreshold: 3,
        isActive: true,
      },
      {
        id: `v-${Date.now()}-l`,
        sku: `PRF-NEW-L`,
        size: 'L',
        colorName: 'Terracotta',
        colorHex: '#C05621',
        stockQuantity: 4,
        lowStockThreshold: 3,
        isActive: true,
      },
    ]
  );

  const selectedCategoryObj = CATEGORIES.find((c) => c.slug === categorySlug);
  const selectedBrandObj = brands.find((b) => b.id === brandId);

  const filteredBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    const sorted = [...brands].sort((a, b) => {
      if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    if (!q) return sorted;
    return sorted.filter((b) => b.name.toLowerCase().includes(q));
  }, [brands, brandSearch]);

  const exactBrandMatch = useMemo(() => {
    const norm = normalizeBrandName(brandSearch);
    if (!norm) return true;
    return brands.some((b) => b.normalizedName === norm);
  }, [brands, brandSearch]);

  const handleQuickCreateBrand = async () => {
    setBrandError(null);
    const res = await onCreateBrand(brandSearch);
    if (!res.ok || !res.brand) {
      setBrandError(res.error ?? 'Could not create brand.');
      return;
    }
    setBrandId(res.brand.id);
    setBrandSearch('');
    setBrandDropdownOpen(false);
  };

  const handleFileUpload = async (file?: File | null) => {
    if (!file) return;
    setUploadError(null);
    setUploadingImage(true);
    const res = await onUploadImage(file);
    setUploadingImage(false);
    if (!res.ok || !res.url) {
      setUploadError(res.error ?? 'Image upload failed.');
      return;
    }
    setImages((prev) => [
      {
        id: `img-${Date.now()}`,
        url: res.url!,
        alt: title.trim() || file.name,
        isPrimary: prev.length === 0,
      },
      ...prev.map((img) => ({ ...img, isPrimary: false })),
    ]);
  };

  const toggleCollection = (slug: CollectionSlug) => {
    setCollections((prev) =>
      prev.includes(slug) ? prev.filter((c) => c !== slug) : [...prev, slug]
    );
  };

  const toggleTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleAddCustomTag = () => {
    const clean = customTagInput.trim();
    if (!clean) return;
    if (!tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setTags((prev) => [...prev, clean]);
    }
    setCustomTagInput('');
  };

  const addVariantRow = () => {
    setVariants((prev) => [
      ...prev,
      {
        id: `v-${Date.now()}-${prev.length}`,
        sku: `PRF-SKU-${Math.floor(100 + Math.random() * 900)}`,
        size: selectedCategoryObj?.sizeScale[0] ?? 'L',
        colorName: 'Charcoal',
        colorHex: '#1E1E1E',
        stockQuantity: 5,
        lowStockThreshold: 3,
        isActive: true,
      },
    ]);
  };

  const updateVariantField = (idx: number, patch: Partial<ProductVariant>) => {
    setVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  };

  const removeVariantRow = (idx: number) => {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || saving) return;
    if (!brandId) {
      setBrandError('Please select or create a brand for this product.');
      return;
    }

    const slug =
      initialProduct?.slug ??
      `${title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-3)}`;

    const parsedSale = salePrice.trim() ? Number(salePrice) : undefined;

    const saved: AdminProduct = {
      id: initialProduct?.id ?? `prod-${Date.now()}`,
      slug,
      title: title.trim(),
      brandId,
      tags,
      categorySlug,
      subCategory: subCategory.trim() || selectedCategoryObj?.subCategories[0] || 'Essentials',
      collections,
      description:
        description.trim() ||
        'Contemporary men’s essential from the Pristine Fashion Closet collection.',
      detailsMaterial: detailsMaterial.trim(),
      careInstructions: careInstructions.trim(),
      basePrice: Math.max(0, Number(basePrice) || 0),
      salePrice: parsedSale && parsedSale > 0 ? parsedSale : undefined,
      isPriceVisible,
      isPublished,
      isFeatured,
      badge: badge.trim() || undefined,
      hasDemoVideo,
      videoCaption: hasDemoVideo ? 'Product demonstration video preview' : undefined,
      videoUrl: hasDemoVideo && videoUrl.trim() ? videoUrl.trim() : undefined,
      images: images.map((img, idx) => ({
        ...img,
        alt: img.alt || title.trim(),
        isPrimary: idx === 0,
      })),
      variants,
      createdAt: initialProduct?.createdAt ?? new Date().toISOString(),
    };

    setSaving(true);
    const ok = await onSave(saved);
    setSaving(false);
    if (ok) onClose();
  };

  const primaryUrl = images[0]?.url ?? '/images/prod-shirt-cuban.jpg';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-border-subtle bg-brand-porcelain shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border-subtle bg-white px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-burnt-orange">
              Catalog Management
            </p>
            <h2 className="font-display text-lg font-semibold text-brand-charcoal">
              {isEditing ? `Edit Product — ${initialProduct?.title}` : 'Add New Product'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-sm hover:bg-surface-warm"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-6 overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-brand-charcoal">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sandstone Tailored Linen Co-ord"
                className="mt-1.5 h-10 w-full rounded-sm border border-border-default bg-white px-3 text-sm focus:border-brand-terracotta focus:outline-none"
              />
            </div>

            <div className="relative sm:col-span-2">
              <label className="block text-xs font-semibold text-brand-charcoal">
                Brand * <span className="font-normal text-ink-muted">(One structured brand per product)</span>
              </label>
              <button
                type="button"
                onClick={() => setBrandDropdownOpen((v) => !v)}
                className="mt-1.5 flex h-10 w-full items-center justify-between rounded-sm border border-border-default bg-white px-3 text-left text-sm text-brand-charcoal focus:border-brand-terracotta focus:outline-none"
              >
                <span>
                  {selectedBrandObj ? (
                    <>
                      <strong>{selectedBrandObj.name}</strong>
                      {!selectedBrandObj.isActive && (
                        <span className="ml-2 rounded-xs bg-surface-warm px-1.5 py-0.5 text-[10px] text-ink-muted">
                          Inactive
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="text-ink-muted">Select a brand...</span>
                  )}
                </span>
                <ChevronDown className="h-4 w-4 text-ink-muted" />
              </button>

              {brandError && <p className="mt-1 text-xs text-status-error">{brandError}</p>}

              {brandDropdownOpen && (
                <div className="absolute right-0 left-0 z-30 mt-1 rounded-md border border-border-default bg-white shadow-lg">
                  <div className="flex items-center gap-2 border-b border-border-subtle px-3 py-2">
                    <Search className="h-3.5 w-3.5 text-ink-muted" />
                    <input
                      type="text"
                      autoFocus
                      value={brandSearch}
                      onChange={(e) => {
                        setBrandSearch(e.target.value);
                        setBrandError(null);
                      }}
                      placeholder="Search existing brands or type a new one (e.g. Celine)..."
                      className="w-full bg-transparent text-xs focus:outline-none"
                    />
                  </div>
                  <div className="max-h-48 overflow-y-auto py-1">
                    {filteredBrands.map((b) => {
                      const active = b.id === brandId;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            setBrandId(b.id);
                            setBrandDropdownOpen(false);
                            setBrandSearch('');
                            setBrandError(null);
                          }}
                          className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-surface-warm ${
                            active ? 'bg-surface-accent-subtle font-semibold text-brand-terracotta' : 'text-brand-charcoal'
                          }`}
                        >
                          <span>
                            {b.name}
                            {!b.isActive && (
                              <span className="ml-1.5 text-[10px] text-ink-muted">(Inactive)</span>
                            )}
                          </span>
                          {active && <Check className="h-3.5 w-3.5" />}
                        </button>
                      );
                    })}
                    {filteredBrands.length === 0 && (
                      <p className="px-3 py-2 text-xs text-ink-muted">
                        No existing brand matches &ldquo;{brandSearch}&rdquo;.
                      </p>
                    )}
                  </div>
                  {brandSearch.trim() && !exactBrandMatch && (
                    <div className="border-t border-border-subtle p-2">
                      <button
                        type="button"
                        onClick={handleQuickCreateBrand}
                        className="flex w-full items-center justify-center gap-1.5 rounded-sm bg-brand-terracotta px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-burnt-orange"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add &ldquo;{brandSearch.trim()}&rdquo; as new brand
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-charcoal">Category</label>
              <select
                value={categorySlug}
                onChange={(e) => {
                  const next = e.target.value as CategorySlug;
                  setCategorySlug(next);
                  const cat = CATEGORIES.find((c) => c.slug === next);
                  if (cat?.subCategories[0]) setSubCategory(cat.subCategories[0]);
                }}
                className="mt-1.5 h-10 w-full rounded-sm border border-border-default bg-white px-3 text-sm focus:border-brand-terracotta focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-charcoal">Sub-Category</label>
              <input
                type="text"
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-sm border border-border-default bg-white px-3 text-sm focus:border-brand-terracotta focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 rounded-md border border-border-subtle bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-brand-charcoal">
                  Product Photography (Cloudinary Upload or Preset)
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm bg-brand-charcoal px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-terracotta">
                  {uploadingImage ? (
                    <>
                      <PristineInlineLoader />
                      <span>Uploading</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-3.5 w-3.5" />
                      Upload Image
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    disabled={uploadingImage}
                    className="hidden"
                    onChange={(e) => {
                      handleFileUpload(e.target.files?.[0]);
                      e.currentTarget.value = '';
                    }}
                  />
                </label>
              </div>
              {uploadError && <p className="mt-1.5 text-xs text-status-error">{uploadError}</p>}

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] text-ink-muted">Primary Image URL</label>
                  <input
                    type="text"
                    value={primaryUrl}
                    onChange={(e) => {
                      const nextUrl = e.target.value;
                      setImages((prev) => [{ ...prev[0], url: nextUrl }, ...prev.slice(1)]);
                    }}
                    className="mt-1 h-9 w-full rounded-sm border border-border-default bg-surface-warm/40 px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-ink-muted">Quick Studio Sample</label>
                  <select
                    value={SAMPLE_IMAGE_OPTIONS.some((o) => o.url === primaryUrl) ? primaryUrl : ''}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setImages((prev) => [{ ...prev[0], url: e.target.value }, ...prev.slice(1)]);
                    }}
                    className="mt-1 h-9 w-full rounded-sm border border-border-default bg-white px-2.5 text-xs"
                  >
                    <option value="">Select sample studio asset...</option>
                    {SAMPLE_IMAGE_OPTIONS.map((img) => (
                      <option key={img.url} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-brand-charcoal">
                Optional Badge
              </label>
              <input
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="New Arrival, Best Seller, Sale, Limited"
                className="mt-1.5 h-10 w-full rounded-sm border border-border-default bg-white px-3 text-sm focus:border-brand-terracotta focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-md border border-border-subtle bg-white p-4">
            <label className="block text-xs font-semibold text-brand-charcoal">
              Product Tags{' '}
              <span className="font-normal text-ink-muted">
                (Optional — separate from Brand, e.g. Casual, Formal, Summer)
              </span>
            </label>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {SUGGESTED_TAGS.map((tag) => {
                const active = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? 'border-brand-charcoal bg-brand-charcoal text-white'
                        : 'border-border-subtle bg-surface-warm/60 text-ink-secondary hover:border-brand-charcoal'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
              {tags
                .filter((t) => !SUGGESTED_TAGS.includes(t))
                .map((custom) => (
                  <button
                    key={custom}
                    type="button"
                    onClick={() => toggleTag(custom)}
                    className="inline-flex items-center gap-1 rounded-full border border-brand-terracotta bg-brand-terracotta px-2.5 py-1 text-[11px] font-medium text-white"
                  >
                    {custom} <X className="h-3 w-3" />
                  </button>
                ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={customTagInput}
                onChange={(e) => setCustomTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomTag();
                  }
                }}
                placeholder="Add custom tag..."
                className="h-9 flex-1 rounded-sm border border-border-default bg-surface-warm/40 px-3 text-xs focus:border-brand-terracotta focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddCustomTag}
                className="h-9 rounded-sm border border-border-default px-3 text-xs font-semibold text-brand-charcoal hover:border-brand-charcoal"
              >
                Add Tag
              </button>
            </div>
          </div>

          <div className="rounded-md border border-brand-terracotta/30 bg-surface-accent-subtle/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-burnt-orange">
                  Pricing &amp; Public Price Visibility
                </p>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Actual price stays saved privately in the Admin Dashboard. Switching to Hidden
                  displays &ldquo;Price on Request&rdquo; and replaces Add to Cart with WhatsApp
                  enquiry.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPriceVisible((v) => !v)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  isPriceVisible
                    ? 'bg-status-success text-brand-porcelain'
                    : 'bg-brand-charcoal text-brand-porcelain'
                }`}
              >
                {isPriceVisible ? (
                  <>
                    <Eye className="h-3.5 w-3.5" /> Public Price Visible
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" /> Hidden (Price on Request)
                  </>
                )}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-brand-charcoal">
                  Saved Base Price (NGN ₦) *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={basePrice}
                  onChange={(e) => setBasePrice(Number(e.target.value))}
                  className="mt-1.5 h-10 w-full rounded-sm border border-border-default bg-white px-3 text-sm tabular-nums focus:border-brand-terracotta focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-charcoal">
                  Optional Sale Price (NGN ₦)
                </label>
                <input
                  type="number"
                  min={0}
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  placeholder="Leave blank if not on sale"
                  className="mt-1.5 h-10 w-full rounded-sm border border-border-default bg-white px-3 text-sm tabular-nums focus:border-brand-terracotta focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-xs font-semibold text-brand-charcoal">Collections</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {COLLECTIONS.map((col) => {
                  const active = collections.includes(col.slug);
                  return (
                    <button
                      key={col.slug}
                      type="button"
                      onClick={() => toggleCollection(col.slug)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium ${
                        active
                          ? 'border-brand-terracotta bg-brand-terracotta text-brand-porcelain'
                          : 'border-border-default bg-white text-ink-secondary'
                      }`}
                    >
                      {col.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-5 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 accent-brand-terracotta"
                />
                Published on Storefront
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-brand-terracotta"
                />
                Featured
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={hasDemoVideo}
                  onChange={(e) => setHasDemoVideo(e.target.checked)}
                  className="h-4 w-4 accent-brand-terracotta"
                />
                Include Video Slot
              </label>
            </div>
          </div>

          {hasDemoVideo && (
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal">
                Optional Video URL (MP4 / Cloudinary)
              </label>
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://res.cloudinary.com/.../demo.mp4"
                className="mt-1.5 h-10 w-full rounded-sm border border-border-default bg-white px-3 text-xs"
              />
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1.5 w-full rounded-sm border border-border-default bg-white p-3 text-sm focus:border-brand-terracotta focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-brand-charcoal">
                  Fabric / Details
                </label>
                <input
                  type="text"
                  value={detailsMaterial}
                  onChange={(e) => setDetailsMaterial(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-sm border border-border-default bg-white px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-charcoal">
                  Care Instructions
                </label>
                <input
                  type="text"
                  value={careInstructions}
                  onChange={(e) => setCareInstructions(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-sm border border-border-default bg-white px-3 text-xs"
                />
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-brand-charcoal">
                Size × Colour Variants &amp; Stock Quantities
              </h3>
              <button
                type="button"
                onClick={addVariantRow}
                className="inline-flex items-center gap-1 rounded-xs bg-brand-charcoal px-2.5 py-1 text-[11px] font-semibold text-brand-porcelain hover:bg-brand-terracotta"
              >
                <Plus className="h-3 w-3" /> Add Variant
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {variants.map((v, idx) => (
                <div
                  key={v.id}
                  className="grid grid-cols-12 items-center gap-2 rounded-sm border border-border-subtle bg-white p-2.5 text-xs"
                >
                  <input
                    type="text"
                    value={v.sku}
                    onChange={(e) => updateVariantField(idx, { sku: e.target.value })}
                    placeholder="SKU"
                    className="col-span-3 h-8 rounded-xs border border-border-default px-2 font-mono text-[11px]"
                  />
                  <input
                    type="text"
                    value={v.size}
                    onChange={(e) => updateVariantField(idx, { size: e.target.value })}
                    placeholder="Size"
                    className="col-span-2 h-8 rounded-xs border border-border-default px-2"
                  />
                  <input
                    type="text"
                    value={v.colorName}
                    onChange={(e) => updateVariantField(idx, { colorName: e.target.value })}
                    placeholder="Colour"
                    className="col-span-3 h-8 rounded-xs border border-border-default px-2"
                  />
                  <input
                    type="color"
                    value={v.colorHex}
                    onChange={(e) => updateVariantField(idx, { colorHex: e.target.value })}
                    className="col-span-1 h-8 w-full cursor-pointer rounded-xs border border-border-default"
                  />
                  <input
                    type="number"
                    min={0}
                    value={v.stockQuantity}
                    onChange={(e) =>
                      updateVariantField(idx, { stockQuantity: Math.max(0, Number(e.target.value)) })
                    }
                    title="Stock Quantity"
                    className="col-span-2 h-8 rounded-xs border border-border-default px-2 tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => removeVariantRow(idx)}
                    disabled={variants.length <= 1}
                    className="col-span-1 flex justify-center text-ink-muted hover:text-status-error disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-border-subtle pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-sm border border-border-default px-5 text-xs font-semibold uppercase tracking-[0.08em] text-brand-charcoal hover:bg-surface-warm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-sm bg-brand-terracotta px-6 text-xs font-semibold uppercase tracking-[0.1em] text-brand-porcelain hover:bg-brand-burnt-orange disabled:opacity-50"
            >
              {saving ? (
                <>
                  <PristineInlineLoader />
                  <span>Saving</span>
                </>
              ) : isEditing ? (
                'Save Changes'
              ) : (
                'Create Product'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
