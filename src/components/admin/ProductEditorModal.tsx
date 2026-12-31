'use client';

import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, Eye, EyeOff, Plus, Search, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { PristineInlineLoader } from '@/components/PristineLoader';
import { CATEGORIES, COLLECTIONS } from '@/data/catalog';
import {
  buildUniqueVariantSku,
  FASHION_COLORS,
  resolveColorHex,
} from '@/lib/fashion-colors';
import {
  AdminProduct,
  Brand,
  Category,
  CategorySlug,
  Collection,
  CollectionSlug,
  normalizeBrandName,
  ProductImage,
  ProductVariant,
} from '@/types/commerce';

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

const COMMON_COLORS = FASHION_COLORS.map((c) => c.name);

const QUICK_SWATCH_COLORS = FASHION_COLORS.slice(0, 18);

const SIZE_RUN_PRESETS: Array<{ id: string; label: string; sizes: string[] }> = [
  { id: 'clothing', label: 'S – XL', sizes: ['S', 'M', 'L', 'XL'] },
  { id: 'extended', label: 'XS – XXL', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
  { id: 'footwear', label: 'Footwear 40–45', sizes: ['40', '41', '42', '43', '44', '45'] },
  { id: 'trousers', label: 'Waist 30–38', sizes: ['30', '32', '34', '36', '38'] },
  { id: 'one-size', label: 'One Size', sizes: ['One Size'] },
];

interface ProductEditorModalProps {
  initialProduct: AdminProduct | null;
  brands: Brand[];
  categories?: Category[];
  collections?: Collection[];
  onCreateBrand: (name: string) => Promise<{ ok: boolean; brand?: Brand; error?: string }>;
  onUploadImage: (file: File) => Promise<{ ok: boolean; url?: string; error?: string }>;
  onUploadVideo?: (file: File) => Promise<{ ok: boolean; url?: string; error?: string }>;
  onClose: () => void;
  onSave: (product: AdminProduct) => Promise<boolean>;
}

export function ProductEditorModal({
  initialProduct,
  brands,
  categories: propCategories,
  collections: propCollections,
  onCreateBrand,
  onUploadImage,
  onUploadVideo,
  onClose,
  onSave,
}: ProductEditorModalProps) {
  const isEditing = Boolean(initialProduct);
  const categoryList = propCategories && propCategories.length > 0 ? propCategories : CATEGORIES;
  const collectionList = propCollections && propCollections.length > 0 ? propCollections : COLLECTIONS;

  const [title, setTitle] = useState(initialProduct?.title ?? '');
  const [brandId, setBrandId] = useState<string>(
    initialProduct?.brandId ?? brands.find((b) => b.isActive)?.id ?? brands[0]?.id ?? ''
  );
  const [brandDropdownOpen, setBrandDropdownOpen] = useState(false);
  const [brandSearch, setBrandSearch] = useState('');
  const [brandError, setBrandError] = useState<string | null>(null);

  const [categorySlug, setCategorySlug] = useState<CategorySlug>(
    initialProduct?.categorySlug ?? categoryList[0]?.slug ?? 'sets-coords'
  );
  const [subCategory, setSubCategory] = useState(
    initialProduct?.subCategory ?? categoryList[0]?.subCategories[0] ?? 'Matching Sets'
  );
  const [collections, setCollections] = useState<CollectionSlug[]>(
    initialProduct?.collections ?? ['new-arrivals']
  );
  const [tags, setTags] = useState<string[]>(initialProduct?.tags ?? []);
  const [customTagInput, setCustomTagInput] = useState('');

  const [description, setDescription] = useState(initialProduct?.description ?? '');
  const [detailsMaterial, setDetailsMaterial] = useState(
    initialProduct?.detailsMaterial ?? ''
  );
  const [careInstructions, setCareInstructions] = useState(
    initialProduct?.careInstructions ?? ''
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
    initialProduct?.images?.length ? initialProduct.images : []
  );
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [hasDemoVideo, setHasDemoVideo] = useState<boolean>(
    initialProduct?.hasDemoVideo ?? false
  );
  const [videoUrl, setVideoUrl] = useState<string>(initialProduct?.videoUrl ?? '');
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoUploadError, setVideoUploadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const initialCategoryObj = categoryList.find(
    (c) => c.slug === (initialProduct?.categorySlug ?? categoryList[0]?.slug ?? 'sets-coords')
  );
  const [quickColorName, setQuickColorName] = useState('Black');
  const [quickColorHex, setQuickColorHex] = useState('#181818');
  const [quickColorSearch, setQuickColorSearch] = useState('');
  const [quickSizesText, setQuickSizesText] = useState(
    (initialCategoryObj?.sizeScale?.length
      ? initialCategoryObj.sizeScale
      : ['S', 'M', 'L', 'XL']
    ).join(', ')
  );
  const [quickStock, setQuickStock] = useState(5);
  const [quickFeedback, setQuickFeedback] = useState<string | null>(null);
  const [activeRowColorMenu, setActiveRowColorMenu] = useState<number | null>(null);

  const [defaultSkuSeed] = useState(() =>
    Math.random().toString(36).slice(2, 6).toUpperCase()
  );

  const [variants, setVariants] = useState<ProductVariant[]>(
    initialProduct?.variants ?? [
      {
        id: `v-${Date.now()}-m`,
        sku: `PRF-${defaultSkuSeed}-TER-M`,
        size: 'M',
        colorName: 'Terracotta',
        colorHex: '#C05621',
        stockQuantity: 5,
        lowStockThreshold: 3,
        isActive: true,
      },
      {
        id: `v-${Date.now()}-l`,
        sku: `PRF-${defaultSkuSeed}-TER-L`,
        size: 'L',
        colorName: 'Terracotta',
        colorHex: '#C05621',
        stockQuantity: 4,
        lowStockThreshold: 3,
        isActive: true,
      },
    ]
  );

  const selectedCategoryObj = categoryList.find((c) => c.slug === categorySlug);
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

  const handleFilesUpload = async (
    fileList?: FileList | null,
    mode: 'primary' | 'append' = 'append'
  ) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);
    setUploadingImage(true);
    const files = Array.from(fileList);
    const uploaded: ProductImage[] = [];

    for (let idx = 0; idx < files.length; idx += 1) {
      const file = files[idx];
      const res = await onUploadImage(file);
      if (!res.ok || !res.url) {
        setUploadError(res.error ?? `Failed to upload ${file.name}.`);
        continue;
      }
      uploaded.push({
        id: `img-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        url: res.url,
        alt: title.trim() || file.name,
        isPrimary: false,
      });
    }

    setUploadingImage(false);
    if (uploaded.length === 0) return;

    setImages((prev) => {
      if (mode === 'primary') {
        const [first, ...restUploaded] = uploaded;
        const next = [
          { ...first, isPrimary: true },
          ...prev.map((img) => ({ ...img, isPrimary: false })),
          ...restUploaded.map((img) => ({ ...img, isPrimary: false })),
        ];
        return next;
      }
      const hasPrimary = prev.some((img) => img.isPrimary);
      return [
        ...prev,
        ...uploaded.map((img, i) => ({
          ...img,
          isPrimary: !hasPrimary && prev.length === 0 && i === 0,
        })),
      ];
    });
  };

  const handleSetPrimaryImage = (imageId: string) => {
    setImages((prev) => {
      const target = prev.find((img) => img.id === imageId);
      if (!target) return prev;
      const others = prev.filter((img) => img.id !== imageId);
      return [
        { ...target, isPrimary: true },
        ...others.map((img) => ({ ...img, isPrimary: false })),
      ];
    });
  };

  const handleVideoUpload = async (file?: File | null) => {
    if (!file || !onUploadVideo) return;
    setVideoUploadError(null);
    setUploadingVideo(true);
    const res = await onUploadVideo(file);
    setUploadingVideo(false);
    if (!res.ok || !res.url) {
      setVideoUploadError(res.error ?? 'Video upload failed.');
      return;
    }
    setVideoUrl(res.url);
  };

  const handleAddGalleryUrl = (urlInput?: string) => {
    const clean = (urlInput ?? newImageUrl).trim();
    if (!clean) return;
    setImages((prev) => [
      ...prev,
      {
        id: `img-${Date.now()}-${prev.length}`,
        url: clean,
        alt: title.trim() || 'Product image',
        isPrimary: prev.length === 0,
      },
    ]);
    if (!urlInput) setNewImageUrl('');
  };

  const handleRemoveImage = (imageId: string) => {
    setImages((prev) => {
      if (prev.length <= 1) return prev;
      const filtered = prev.filter((img) => img.id !== imageId);
      if (!filtered.some((img) => img.isPrimary) && filtered[0]) {
        filtered[0] = { ...filtered[0], isPrimary: true };
      }
      return filtered;
    });
  };

  const toggleCollection = (slug: CollectionSlug) => {
    setCollections((prev) => {
      const adding = !prev.includes(slug);
      if (adding && slug === 'new-arrivals') {
        setTags((t) => (t.includes('New Arrival') ? t : [...t, 'New Arrival']));
      }
      if (adding && slug === 'best-sellers') {
        setTags((t) => (t.includes('Bestseller') ? t : [...t, 'Bestseller']));
      }
      return adding ? [...prev, slug] : prev.filter((c) => c !== slug);
    });
  };

  const toggleTag = (tag: string) => {
    setTags((prev) => {
      const adding = !prev.includes(tag);
      if (adding && tag === 'New Arrival') {
        setCollections((c) => (c.includes('new-arrivals') ? c : [...c, 'new-arrivals']));
      }
      if (adding && tag === 'Bestseller') {
        setCollections((c) => (c.includes('best-sellers') ? c : [...c, 'best-sellers']));
      }
      return adding ? [...prev, tag] : prev.filter((t) => t !== tag);
    });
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
    setVariants((prev) => {
      const existingSkus = new Set(prev.map((v) => v.sku.toUpperCase()));
      const defaultSize = selectedCategoryObj?.sizeScale[0] ?? 'L';
      const sku = buildUniqueVariantSku(
        title.trim() || subCategory.trim() || 'Pristine',
        'Charcoal',
        defaultSize,
        existingSkus
      );
      return [
        ...prev,
        {
          id: `v-${Date.now()}-${prev.length}`,
          sku,
          size: defaultSize,
          colorName: 'Charcoal',
          colorHex: '#2F3134',
          stockQuantity: 5,
          lowStockThreshold: 3,
          isActive: true,
        },
      ];
    });
  };

  const handleQuickColorSelect = (name: string, explicitHex?: string) => {
    setQuickColorName(name);
    setQuickColorHex(explicitHex ?? resolveColorHex(name, quickColorHex));
    setQuickFeedback(null);
  };

  const handleGenerateSizeRun = () => {
    const cleanColor = quickColorName.trim() || 'Assorted';
    const resolvedHex = resolveColorHex(cleanColor, quickColorHex);
    const parsedSizes = Array.from(
      new Set(
        quickSizesText
          .split(/[,;]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );
    if (parsedSizes.length === 0) {
      setQuickFeedback('Enter at least one size (e.g. S, M, L, XL or 40, 41, 42).');
      return;
    }

    const existingSkus = new Set(variants.map((v) => v.sku.toUpperCase()));
    const existingPairs = new Set(
      variants.map(
        (v) => `${v.colorName.trim().toLowerCase()}::${v.size.trim().toLowerCase()}`
      )
    );

    const created: ProductVariant[] = [];
    for (let i = 0; i < parsedSizes.length; i += 1) {
      const sz = parsedSizes[i];
      const pairKey = `${cleanColor.toLowerCase()}::${sz.toLowerCase()}`;
      if (existingPairs.has(pairKey)) continue;
      const sku = buildUniqueVariantSku(
        title.trim() || subCategory.trim() || 'Pristine',
        cleanColor,
        sz,
        existingSkus
      );
      existingSkus.add(sku.toUpperCase());
      existingPairs.add(pairKey);
      created.push({
        id: `v-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
        sku,
        size: sz,
        colorName: cleanColor,
        colorHex: resolvedHex,
        stockQuantity: Math.max(0, Number(quickStock) || 0),
        lowStockThreshold: 3,
        isActive: true,
      });
    }

    if (created.length === 0) {
      setQuickFeedback(`All selected sizes for ${cleanColor} already exist below.`);
      return;
    }

    setVariants((prev) => [...prev, ...created]);
    setQuickFeedback(
      `Added ${created.length} ${created.length === 1 ? 'variant' : 'variants'} for ${cleanColor} (${created.map((c) => c.size).join(', ')}).`
    );
  };

  const updateVariantField = (idx: number, patch: Partial<ProductVariant>) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== idx) return v;
        if (patch.colorName !== undefined && patch.colorHex === undefined) {
          const autoHex = resolveColorHex(patch.colorName, v.colorHex);
          return { ...v, ...patch, colorHex: autoHex };
        }
        return { ...v, ...patch };
      })
    );
  };

  const removeVariantRow = (idx: number) => {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!title.trim() || saving) return;
    if (!brandId) {
      const msg = 'Please select or create a brand for this product.';
      setBrandError(msg);
      setSubmitError(msg);
      return;
    }
    if (images.length === 0 || !images.some((img) => img.url.trim())) {
      const msg = 'Please upload at least one product image before saving.';
      setUploadError(msg);
      setSubmitError(msg);
      return;
    }

    const seenPairs = new Set<string>();
    for (const v of variants) {
      const pairKey = `${v.colorName.trim().toLowerCase()}::${v.size.trim().toLowerCase()}`;
      if (seenPairs.has(pairKey)) {
        const msg = `Duplicate variant (${v.colorName} / ${v.size}). Remove or change one before saving.`;
        setQuickFeedback(msg);
        setSubmitError(msg);
        return;
      }
      seenPairs.add(pairKey);
    }

    const titleSlug =
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || 'product';
    const slug =
      initialProduct?.slug ?? `${titleSlug}-${Date.now().toString(36).slice(-4)}`;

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

  const primaryUrl = images[0]?.url ?? '';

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
                  const cat = categoryList.find((c) => c.slug === next);
                  if (cat?.subCategories[0]) setSubCategory(cat.subCategories[0]);
                  if (cat?.sizeScale?.length) setQuickSizesText(cat.sizeScale.join(', '));
                }}
                className="mt-1.5 h-10 w-full rounded-sm border border-border-default bg-white px-3 text-sm focus:border-brand-terracotta focus:outline-none"
              >
                {categoryList.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name} {!c.isActive ? '(Inactive)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-brand-charcoal">Sub-Category</label>
              <input
                type="text"
                list="pristine-subcat-suggestions"
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                placeholder="Type or pick sub-category"
                className="mt-1.5 h-10 w-full rounded-sm border border-border-default bg-white px-3 text-sm focus:border-brand-terracotta focus:outline-none"
              />
              <datalist id="pristine-subcat-suggestions">
                {(selectedCategoryObj?.subCategories ?? []).map((sub) => (
                  <option key={sub} value={sub} />
                ))}
              </datalist>
            </div>

            <div className="sm:col-span-2 rounded-md border border-border-subtle bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="block text-xs font-semibold text-brand-charcoal">
                    Product Photography (Cloudinary Upload)
                  </label>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    Upload the main product photo and as many extra angles or colourway shots as needed.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm bg-brand-charcoal px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-terracotta">
                    {uploadingImage ? (
                      <>
                        <PristineInlineLoader />
                        <span>Uploading</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-3.5 w-3.5" />
                        Upload Primary
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      disabled={uploadingImage}
                      className="hidden"
                      onChange={(e) => {
                        handleFilesUpload(e.target.files, 'primary');
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>

                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-brand-charcoal bg-white px-3 py-1.5 text-[11px] font-semibold text-brand-charcoal hover:bg-surface-warm">
                    <Plus className="h-3.5 w-3.5" />
                    Upload Extra Angles
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      multiple
                      disabled={uploadingImage}
                      className="hidden"
                      onChange={(e) => {
                        handleFilesUpload(e.target.files, 'append');
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>
              {uploadError && <p className="mt-1.5 text-xs text-status-error">{uploadError}</p>}

              {primaryUrl && (
                <div className="mt-3">
                  <label className="block text-[11px] text-ink-muted">Primary Image URL</label>
                  <input
                    type="text"
                    value={primaryUrl}
                    onChange={(e) => {
                      const nextUrl = e.target.value;
                      setImages((prev) =>
                        prev.map((img, i) =>
                          img.isPrimary || i === 0 ? { ...img, url: nextUrl } : img
                        )
                      );
                    }}
                    className="mt-1 h-9 w-full rounded-sm border border-border-default bg-surface-warm/40 px-3 text-xs"
                  />
                </div>
              )}

              <div className="mt-3 flex gap-2">
                <input
                  type="url"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="Or paste an external image URL (https://...)"
                  className="h-9 flex-1 rounded-sm border border-border-default bg-surface-warm/40 px-3 text-xs focus:border-brand-terracotta focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleAddGalleryUrl()}
                  className="h-9 rounded-sm border border-border-default px-3 text-xs font-semibold text-brand-charcoal hover:border-brand-charcoal"
                >
                  + Add URL
                </button>
              </div>

              {images.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {images.map((img, idx) => (
                    <div
                      key={img.id}
                      className={`relative rounded-sm border p-2 ${
                        img.isPrimary
                          ? 'border-brand-terracotta bg-surface-accent-subtle/40'
                          : 'border-border-subtle bg-surface-warm/30'
                      }`}
                    >
                      <img
                        src={img.url}
                        alt={img.alt}
                        className="aspect-[4/5] w-full rounded-xs object-cover object-top"
                      />
                      <input
                        type="text"
                        list="pristine-color-suggestions"
                        value={img.colorName ?? ''}
                        onChange={(e) =>
                          setImages((prev) =>
                            prev.map((item) =>
                              item.id === img.id ? { ...item, colorName: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Optional colour tag"
                        className="mt-1.5 h-7 w-full rounded-xs border border-border-default bg-white px-2 text-[10px]"
                      />
                      <div className="mt-1.5 flex items-center justify-between gap-1 text-[10px]">
                        {img.isPrimary ? (
                          <span className="font-bold uppercase tracking-[0.08em] text-brand-terracotta">
                            Primary
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetPrimaryImage(img.id)}
                            className="font-medium text-brand-charcoal hover:text-brand-terracotta hover:underline"
                          >
                            Set Primary
                          </button>
                        )}
                        {images.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(img.id)}
                            aria-label={`Remove image ${idx + 1}`}
                            className="text-ink-muted hover:text-status-error"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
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
              Style &amp; Search Tags{' '}
              <span className="font-normal text-ink-muted">
                (Optional descriptors e.g. Casual, Formal, Summer · selecting New Arrival or
                Bestseller also enables its matching Storefront Collection below)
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
              <span className="block text-xs font-semibold text-brand-charcoal">
                Storefront Placement (Collections)
              </span>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                Controls Home New Arrivals, Menu links &amp; Shop Collection filters.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {collectionList.map((col) => {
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
            <div className="rounded-md border border-border-subtle bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="block text-xs font-semibold text-brand-charcoal">
                    Product Video Clip (Cloudinary Upload)
                  </label>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    MP4, MOV (iPhone), or WebM · Max 50 MB (recommended under 20 MB / 15–30s for fast loading on mobile).
                  </p>
                </div>
                {onUploadVideo && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm bg-brand-charcoal px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-brand-terracotta">
                    {uploadingVideo ? (
                      <>
                        <PristineInlineLoader />
                        <span>Uploading Video</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-3.5 w-3.5" />
                        {videoUrl ? 'Replace Video' : 'Upload Video'}
                      </>
                    )}
                    <input
                      type="file"
                      accept="video/mp4,video/quicktime,video/webm,video/x-m4v,.mp4,.mov,.webm,.m4v"
                      disabled={uploadingVideo}
                      className="hidden"
                      onChange={(e) => {
                        handleVideoUpload(e.target.files?.[0]);
                        e.currentTarget.value = '';
                      }}
                    />
                  </label>
                )}
              </div>

              {videoUploadError && (
                <p className="text-xs text-status-error">{videoUploadError}</p>
              )}

              <div>
                <label className="block text-[11px] text-ink-muted">
                  Or paste an external video URL (MP4 / Cloudinary)
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://res.cloudinary.com/.../demo.mp4"
                    className="h-9 flex-1 rounded-sm border border-border-default bg-surface-warm/40 px-3 text-xs focus:border-brand-terracotta focus:bg-white focus:outline-none"
                  />
                  {videoUrl && (
                    <button
                      type="button"
                      onClick={() => setVideoUrl('')}
                      className="h-9 rounded-sm border border-border-default px-3 text-xs font-medium text-ink-muted hover:text-status-error"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {videoUrl && (
                <video
                  src={videoUrl}
                  controls
                  playsInline
                  preload="metadata"
                  className="aspect-video max-h-48 w-full rounded-sm bg-black"
                />
              )}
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
                  Fabric / Details{' '}
                  <span className="font-normal text-ink-muted">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={detailsMaterial}
                  onChange={(e) => setDetailsMaterial(e.target.value)}
                  placeholder="e.g. 100% Cotton · Tailored contemporary fit"
                  className="mt-1.5 h-10 w-full rounded-sm border border-border-default bg-white px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-charcoal">
                  Care Instructions{' '}
                  <span className="font-normal text-ink-muted">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={careInstructions}
                  onChange={(e) => setCareInstructions(e.target.value)}
                  placeholder="e.g. Cold gentle wash. Line dry."
                  className="mt-1.5 h-10 w-full rounded-sm border border-border-default bg-white px-3 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-brand-charcoal">
                  Size × Colour Variants, Price Override &amp; Stock
                </h3>
                <p className="text-[11px] text-ink-muted">
                  Use the 1-click size run builder below to add multiple sizes at once, or pick any
                  named colour swatch — hex shades match automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={addVariantRow}
                className="inline-flex items-center gap-1 rounded-xs bg-brand-charcoal px-2.5 py-1 text-[11px] font-semibold text-brand-porcelain hover:bg-brand-terracotta"
              >
                <Plus className="h-3 w-3" /> Add Single Row
              </button>
            </div>

            {/* 1-Click Quick Size Run Builder */}
            <div className="rounded-md border border-brand-terracotta/25 bg-surface-accent-subtle/45 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 font-semibold text-brand-burnt-orange">
                  <Sparkles className="h-3.5 w-3.5" /> Quick Add Size Run (For a Colour)
                </p>
                <span className="text-[10px] text-ink-muted">
                  Unique SKUs generate automatically
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-brand-charcoal">
                    1. Pick or type a Colour:
                  </span>
                  <div className="relative flex items-center">
                    <Search className="pointer-events-none absolute left-2 h-3 w-3 text-ink-muted" />
                    <input
                      type="text"
                      value={quickColorSearch}
                      onChange={(e) => setQuickColorSearch(e.target.value)}
                      placeholder="Filter swatches..."
                      className="h-7 w-40 rounded-xs border border-border-default bg-white pl-6 pr-2 text-[11px]"
                    />
                  </div>
                </div>

                <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto py-0.5">
                  {(quickColorSearch.trim()
                    ? FASHION_COLORS.filter((c) =>
                        `${c.name} ${c.keywords?.join(' ') ?? ''}`
                          .toLowerCase()
                          .includes(quickColorSearch.trim().toLowerCase())
                      )
                    : QUICK_SWATCH_COLORS
                  ).map((col) => {
                    const selected =
                      quickColorName.trim().toLowerCase() === col.name.toLowerCase();
                    return (
                      <button
                        key={col.name}
                        type="button"
                        onClick={() => handleQuickColorSelect(col.name, col.hex)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          selected
                            ? 'border-brand-terracotta bg-white text-brand-charcoal ring-1 ring-brand-terracotta'
                            : 'border-border-subtle bg-white text-ink-secondary hover:border-brand-charcoal'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-black/15"
                          style={{ backgroundColor: col.hex }}
                        />
                        {col.name}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                      Selected Colour
                    </label>
                    <div className="mt-1 flex items-center gap-1.5">
                      <label
                        title="Optional: fine-tune shade"
                        className="relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xs border border-border-default bg-white"
                      >
                        <span
                          className="h-5 w-5 rounded-full border border-black/15"
                          style={{ backgroundColor: quickColorHex }}
                        />
                        <input
                          type="color"
                          value={quickColorHex}
                          onChange={(e) => setQuickColorHex(e.target.value)}
                          className="sr-only"
                        />
                      </label>
                      <input
                        type="text"
                        list="pristine-color-suggestions"
                        value={quickColorName}
                        onChange={(e) => handleQuickColorSelect(e.target.value)}
                        placeholder="e.g. Black, Navy"
                        className="h-8 min-w-0 flex-1 rounded-xs border border-border-default bg-white px-2 text-xs"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-5">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                        2. Sizes (Comma-separated or Preset)
                      </label>
                    </div>
                    <input
                      type="text"
                      value={quickSizesText}
                      onChange={(e) => setQuickSizesText(e.target.value)}
                      placeholder="S, M, L, XL or 40, 41, 42"
                      className="mt-1 h-8 w-full rounded-xs border border-border-default bg-white px-2 text-xs"
                    />
                  </div>

                  <div className="sm:col-span-3 flex items-end gap-2">
                    <div className="w-16 shrink-0">
                      <label className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                        Stock
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={quickStock}
                        onChange={(e) => setQuickStock(Math.max(0, Number(e.target.value)))}
                        className="mt-1 h-8 w-full rounded-xs border border-border-default bg-white px-2 text-xs tabular-nums"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleGenerateSizeRun}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-xs bg-brand-terracotta px-2.5 text-[11px] font-semibold text-white hover:bg-brand-burnt-orange"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Sizes
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[10px] font-semibold text-ink-muted">Presets:</span>
                  {SIZE_RUN_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setQuickSizesText(preset.sizes.join(', '))}
                      className="rounded-xs border border-border-default bg-white px-2 py-0.5 text-[10px] font-medium text-brand-charcoal hover:border-brand-terracotta hover:text-brand-terracotta"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {quickFeedback && (
                  <p className="text-[11px] font-medium text-brand-burnt-orange">
                    {quickFeedback}
                  </p>
                )}
              </div>
            </div>

            <datalist id="pristine-size-suggestions">
              {Array.from(
                new Set([
                  ...(selectedCategoryObj?.sizeScale ?? []),
                  'XS',
                  'S',
                  'M',
                  'L',
                  'XL',
                  'XXL',
                  '3XL',
                  'One Size',
                ])
              ).map((sz) => (
                <option key={sz} value={sz} />
              ))}
            </datalist>
            <datalist id="pristine-color-suggestions">
              {COMMON_COLORS.map((col) => (
                <option key={col} value={col} />
              ))}
            </datalist>

            <div className="mt-3 space-y-2">
              {variants.map((v, idx) => (
                <div
                  key={v.id}
                  className="rounded-sm border border-border-subtle bg-white p-2.5 text-xs"
                >
                  <div className="grid grid-cols-12 items-center gap-2">
                    <input
                      type="text"
                      value={v.sku}
                      onChange={(e) => updateVariantField(idx, { sku: e.target.value })}
                      placeholder="SKU"
                      title="SKU"
                      className="col-span-6 sm:col-span-3 h-8 rounded-xs border border-border-default px-2 font-mono text-[11px]"
                    />
                    <input
                      type="text"
                      list="pristine-size-suggestions"
                      value={v.size}
                      onChange={(e) => updateVariantField(idx, { size: e.target.value })}
                      placeholder="Size"
                      title="Size (custom or preset)"
                      className="col-span-6 sm:col-span-2 h-8 rounded-xs border border-border-default px-2"
                    />
                    <input
                      type="text"
                      list="pristine-color-suggestions"
                      value={v.colorName}
                      onChange={(e) => updateVariantField(idx, { colorName: e.target.value })}
                      placeholder="Colour"
                      title="Colour name (auto-matches swatch)"
                      className="col-span-5 sm:col-span-2 h-8 rounded-xs border border-border-default px-2"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setActiveRowColorMenu((cur) => (cur === idx ? null : idx))
                      }
                      title="Pick colour from swatches"
                      className="col-span-2 sm:col-span-1 flex h-8 w-full items-center justify-center gap-1 rounded-xs border border-border-default bg-surface-warm/40 hover:border-brand-terracotta"
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-black/15"
                        style={{ backgroundColor: v.colorHex }}
                      />
                      <ChevronDown className="h-3 w-3 text-ink-muted" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      value={v.stockQuantity}
                      onChange={(e) =>
                        updateVariantField(idx, {
                          stockQuantity: Math.max(0, Number(e.target.value)),
                        })
                      }
                      placeholder="Stock"
                      title="Stock Quantity"
                      className="col-span-5 sm:col-span-1 h-8 rounded-xs border border-border-default px-2 tabular-nums"
                    />
                    <input
                      type="number"
                      min={0}
                      value={v.priceOverride ?? ''}
                      onChange={(e) =>
                        updateVariantField(idx, {
                          priceOverride: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      placeholder="₦ Override"
                      title="Optional variant price override (₦)"
                      className="col-span-10 sm:col-span-2 h-8 rounded-xs border border-border-default px-2 text-[11px] tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => removeVariantRow(idx)}
                      disabled={variants.length <= 1}
                      aria-label="Remove variant"
                      className="col-span-2 sm:col-span-1 flex justify-center text-ink-muted hover:text-status-error disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {activeRowColorMenu === idx && (
                    <div className="mt-2.5 rounded-sm border border-border-subtle bg-surface-warm/50 p-2.5">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                          Choose Colour Swatch (or Fine-Tune Shade)
                        </span>
                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-[10px] font-medium text-brand-charcoal">
                          Custom shade:
                          <input
                            type="color"
                            value={v.colorHex}
                            onChange={(e) =>
                              updateVariantField(idx, { colorHex: e.target.value })
                            }
                            className="h-5 w-6 cursor-pointer rounded-xs border border-border-default"
                          />
                        </label>
                      </div>
                      <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                        {FASHION_COLORS.map((col) => (
                          <button
                            key={col.name}
                            type="button"
                            onClick={() => {
                              updateVariantField(idx, {
                                colorName: col.name,
                                colorHex: col.hex,
                              });
                              setActiveRowColorMenu(null);
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                              v.colorName.toLowerCase() === col.name.toLowerCase()
                                ? 'border-brand-terracotta bg-white text-brand-charcoal'
                                : 'border-border-subtle bg-white text-ink-secondary hover:border-brand-charcoal'
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-black/15"
                              style={{ backgroundColor: col.hex }}
                            />
                            {col.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {submitError && (
            <div className="rounded-sm border border-status-error/30 bg-status-error-bg px-3.5 py-2.5 text-xs font-medium text-status-error">
              {submitError}
            </div>
          )}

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
