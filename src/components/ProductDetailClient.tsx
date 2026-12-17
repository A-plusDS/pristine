'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Play,
  Ruler,
  Search,
  ShoppingBag,
  Store,
  Truck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { ScrollReveal } from '@/components/ScrollReveal';
import { optimizeCloudinaryUrl, StoreImage } from '@/components/StoreImage';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';
import {
  buildWhatsAppEnquiryUrl,
  formatNaira,
  useStore,
} from '@/store/useStore';

export function ProductDetailClient({ slug }: { slug: string }) {
  const router = useRouter();
  const {
    publicProducts,
    categories,
    pickupLocations,
    storeSettings,
    getPublicProductBySlug,
    cartCount,
    wishlist,
    toggleWishlist,
    addToCart,
    setCartOpen,
  } = useStore();

  const product = getPublicProductBySlug(slug);

  const uniqueColors = useMemo(() => {
    if (!product) return [];
    const grouped = new Map<
      string,
      { name: string; hex: string; totalStock: number; availableSizes: string[] }
    >();
    for (const v of product.variants) {
      const existing = grouped.get(v.colorName);
      if (existing) {
        existing.totalStock += v.stockQuantity;
        if (v.stockQuantity > 0 && !existing.availableSizes.includes(v.size)) {
          existing.availableSizes.push(v.size);
        }
      } else {
        grouped.set(v.colorName, {
          name: v.colorName,
          hex: v.colorHex,
          totalStock: v.stockQuantity,
          availableSizes: v.stockQuantity > 0 ? [v.size] : [],
        });
      }
    }
    return Array.from(grouped.values());
  }, [product]);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [mobileMediaMode, setMobileMediaMode] = useState<'photos' | 'video'>('photos');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [variantSearchOpen, setVariantSearchOpen] = useState(false);
  const [variantSearchQuery, setVariantSearchQuery] = useState('');
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);

  const mobileGalleryRef = useRef<HTMLDivElement | null>(null);
  const lightboxTrackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!product) return;
    const firstColor = product.variants[0]?.colorName ?? '';
    setSelectedColor(firstColor);
    const firstInStock =
      product.variants.find((v) => v.colorName === firstColor && v.stockQuantity > 0) ??
      product.variants[0];
    setSelectedVariantId(firstInStock?.id ?? '');
    setActiveImageIdx(0);
    setMobileMediaMode('photos');
    setVariantSearchQuery('');
    setVariantSearchOpen(false);
    setQuantity(1);
    if (mobileGalleryRef.current) {
      mobileGalleryRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [product]);

  useEffect(() => {
    if (!zoomOpen) return;
    setLightboxZoomed(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    requestAnimationFrame(() => {
      const track = lightboxTrackRef.current;
      if (track && track.clientWidth > 0) {
        track.scrollTo({ left: activeImageIdx * track.clientWidth, behavior: 'auto' });
      }
    });

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
    // Sync initial lightbox scroll when opened
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomOpen]);

  if (!product) {
    return (
      <div className="mx-auto max-w-container px-6 py-24 text-center">
        <h1 className="font-display text-2xl font-bold text-brand-charcoal">Product not found</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          This piece may have been unpublished or moved.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex h-11 items-center rounded-sm bg-brand-terracotta px-6 text-xs font-semibold uppercase tracking-[0.1em] text-brand-porcelain"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  const category = categories.find((c) => c.slug === product.categorySlug);
  const variantsForColor = product.variants.filter((v) => v.colorName === selectedColor);
  const selectedVariant =
    variantsForColor.find((v) => v.id === selectedVariantId) ?? variantsForColor[0];
  const isWishlisted = wishlist.includes(product.id);
  const isPriceOnRequest = product.priceState.mode === 'PRICE_ON_REQUEST';
  const activeImage = product.images[activeImageIdx] ?? product.images[0];

  const relatedProducts = publicProducts
    .filter((p) => p.id !== product.id && (p.categorySlug === product.categorySlug || p.isFeatured))
    .slice(0, 4);

  const scrollMobileGalleryTo = (idx: number) => {
    setMobileMediaMode('photos');
    setActiveImageIdx(idx);
    const el = mobileGalleryRef.current;
    if (el && el.clientWidth > 0) {
      el.scrollTo({ left: idx * el.clientWidth, behavior: 'smooth' });
    }
  };

  const scrollLightboxTo = (idx: number) => {
    if (!product || product.images.length === 0) return;
    const clamped = Math.max(0, Math.min(product.images.length - 1, idx));
    setLightboxZoomed(false);
    setActiveImageIdx(clamped);
    const el = lightboxTrackRef.current;
    if (el && el.clientWidth > 0) {
      el.scrollTo({ left: clamped * el.clientWidth, behavior: 'smooth' });
    }
  };

  const handleColorSwitch = (colorName: string) => {
    setSelectedColor(colorName);
    const match =
      product.variants.find((v) => v.colorName === colorName && v.stockQuantity > 0) ??
      product.variants.find((v) => v.colorName === colorName);
    if (match) setSelectedVariantId(match.id);
    const colorImgIdx = product.images.findIndex((i) => i.colorName === colorName);
    if (colorImgIdx >= 0) scrollMobileGalleryTo(colorImgIdx);
    setQuantity(1);
  };

  const effectivePrice =
    product.priceState.mode === 'VISIBLE'
      ? (selectedVariant?.priceOverride ?? product.priceState.effectivePrice)
      : 0;
  const discountPercent =
    product.priceState.mode === 'VISIBLE' &&
    !selectedVariant?.priceOverride &&
    product.priceState.salePrice &&
    product.priceState.basePrice > effectivePrice
      ? Math.round(
          ((product.priceState.basePrice - effectivePrice) / product.priceState.basePrice) * 100
        )
      : 0;

  const handleAddToBag = () => {
    if (!selectedVariant) return;
    const res = addToCart(product.id, selectedVariant.id, quantity);
    if (res.ok) setCartOpen(true);
  };

  const handleQuickBuy = () => {
    if (!selectedVariant) return;
    const res = addToCart(product.id, selectedVariant.id, quantity);
    if (res.ok) router.push('/checkout');
  };

  const whatsappEnquiryHref = buildWhatsAppEnquiryUrl(
    product.title,
    product.slug,
    selectedVariant ? `${selectedColor}, Size ${selectedVariant.size}` : selectedColor
  );

  return (
    <div className="mx-auto max-w-container px-4 pt-0 pb-28 sm:px-6 lg:px-10 lg:py-12 lg:pb-20">
      <nav
        aria-label="Breadcrumb"
        className="mb-6 hidden flex-wrap items-center gap-2 text-xs text-ink-muted lg:flex"
      >
        <Link href="/" className="hover:text-brand-burnt-orange">
          Home
        </Link>
        <span>/</span>
        {category && (
          <>
            <Link href={`/categories/${category.slug}`} className="hover:text-brand-burnt-orange">
              {category.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="font-medium text-brand-charcoal">{product.title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-10">
        {/* Media Gallery Column */}
        <div className="lg:col-span-7">
          {/* Mobile (< lg): Edge-to-Edge Horizontal Swipe Gallery + Inline Video Toggle */}
          <div className="relative -mx-4 sm:-mx-6 lg:hidden">
            {mobileMediaMode === 'video' && (product.hasDemoVideo || product.videoUrl) ? (
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-brand-charcoal">
                {product.videoUrl ? (
                  <video
                    src={product.videoUrl}
                    controls
                    autoPlay
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center text-brand-porcelain">
                    {activeImage?.url && (
                      <StoreImage
                        src={activeImage.url}
                        alt={product.title}
                        sizes="100vw"
                        className="object-cover opacity-30"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setVideoModalOpen(true)}
                      className="relative z-10 flex flex-col items-center gap-3"
                    >
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-terracotta shadow-lg">
                        <Play className="h-6 w-6 fill-current text-white" />
                      </span>
                      <span className="text-xs font-medium text-white/90">
                        {product.videoCaption ?? 'Tap to inspect product preview'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div
                ref={mobileGalleryRef}
                onScroll={(e) => {
                  const el = e.currentTarget;
                  if (el.clientWidth <= 0) return;
                  const idx = Math.round(el.scrollLeft / el.clientWidth);
                  if (idx !== activeImageIdx && idx >= 0 && idx < product.images.length) {
                    setActiveImageIdx(idx);
                  }
                }}
                className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {product.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => {
                      setActiveImageIdx(idx);
                      setZoomOpen(true);
                    }}
                    aria-label={`Zoom photograph ${idx + 1} of ${product.images.length}`}
                    className="relative aspect-[4/5] w-full shrink-0 snap-center overflow-hidden bg-surface-warm focus:outline-none"
                  >
                    <StoreImage
                      src={img.url}
                      alt={img.alt ?? product.title}
                      priority={idx === 0}
                      sizes="100vw"
                      className="object-cover object-top"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Minimal Floating Media Overlays: Video/Photos Pill + 1 / N Counter Pill */}
            {(product.hasDemoVideo || product.videoUrl) && (
              <button
                type="button"
                onClick={() =>
                  setMobileMediaMode((m) => (m === 'photos' ? 'video' : 'photos'))
                }
                className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-brand-charcoal/75 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md transition-colors hover:bg-brand-charcoal"
              >
                {mobileMediaMode === 'photos' ? (
                  <>
                    <Play className="h-3 w-3 fill-current" /> Video
                  </>
                ) : (
                  <>
                    <ImageIcon className="h-3 w-3" /> Photos
                  </>
                )}
              </button>
            )}

            {mobileMediaMode === 'photos' && product.images.length > 0 && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Open full-screen photo viewer"
                className="absolute right-3 bottom-3 z-10 rounded-full bg-brand-charcoal/70 px-2.5 py-1 text-[11px] font-semibold tracking-[0.06em] text-white tabular-nums backdrop-blur-md"
              >
                {activeImageIdx + 1} / {product.images.length}
              </button>
            )}
          </div>

          {/* Desktop (lg+): Preserved Architectural Gallery + Thumbnail Strip */}
          <div className="hidden lg:block">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-md border border-border-subtle bg-surface-warm">
              {activeImage?.url && (
                <StoreImage
                  src={activeImage.url}
                  alt={activeImage.alt ?? product.title}
                  priority
                  sizes="58vw"
                  onClick={() => setZoomOpen(true)}
                  className="cursor-zoom-in object-cover object-top"
                />
              )}
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Zoom product photograph"
                className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-brand-porcelain/90 px-3 py-1.5 text-xs font-medium text-brand-charcoal shadow-sm backdrop-blur-sm hover:bg-brand-porcelain"
              >
                <ZoomIn className="h-3.5 w-3.5" /> Zoom
              </button>
              {product.hasDemoVideo && (
                <button
                  type="button"
                  onClick={() => setVideoModalOpen(true)}
                  className="absolute left-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-brand-charcoal/90 px-3.5 py-1.5 text-xs font-medium text-brand-porcelain backdrop-blur-sm hover:bg-brand-terracotta"
                >
                  <Play className="h-3.5 w-3.5 fill-current" /> Product Video Preview
                </button>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                {product.images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`relative h-24 w-20 shrink-0 overflow-hidden rounded-sm border transition-all ${
                      idx === activeImageIdx
                        ? 'border-brand-terracotta ring-2 ring-brand-terracotta/25'
                        : 'border-border-subtle opacity-75 hover:opacity-100'
                    }`}
                  >
                    <StoreImage
                      src={img.url}
                      alt={img.alt}
                      sizes="80px"
                      className="object-cover object-top"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Product Summary & Controls Column (Reordered on mobile: Price + Wishlist First -> Brand/Compact Title) */}
        <div className="flex flex-col lg:col-span-5">
          {/* Price + Mobile Right-Edge Wishlist + Slim Delivery Strip */}
          <div className="order-1 border-b border-border-subtle pb-4 lg:order-4 lg:mt-4 lg:pb-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                {product.priceState.mode === 'VISIBLE' ? (
                  <div className="flex flex-wrap items-baseline gap-2.5 tabular-nums">
                    <span className="text-[26px] font-bold leading-none tracking-tight text-brand-charcoal lg:text-2xl lg:font-semibold">
                      {formatNaira(effectivePrice)}
                    </span>
                    {!selectedVariant?.priceOverride && product.priceState.salePrice && (
                      <span className="text-sm text-ink-muted line-through lg:text-base">
                        {formatNaira(product.priceState.basePrice)}
                      </span>
                    )}
                    {discountPercent > 0 && (
                      <span className="rounded-xs bg-brand-terracotta px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-white">
                        -{discountPercent}%
                      </span>
                    )}
                  </div>
                ) : (
                  <div>
                    <span className="inline-flex items-center rounded-sm bg-surface-accent-subtle px-3 py-1.5 text-base font-semibold text-brand-burnt-orange">
                      Price on Request
                    </span>
                    <p className="mt-2 hidden text-xs text-ink-secondary lg:block">
                      Price for this piece is provided directly by our styling team via WhatsApp.
                      Sizes, colours, and live stock availability remain visible below.
                    </p>
                  </div>
                )}
              </div>

              {/* Mobile Right-Anchored Wishlist Heart */}
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                aria-pressed={isWishlisted}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all active:scale-95 lg:hidden ${
                  isWishlisted
                    ? 'border-brand-terracotta/50 bg-surface-accent-subtle text-brand-terracotta'
                    : 'border-border-default bg-white text-brand-charcoal hover:border-brand-terracotta'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${isWishlisted ? 'fill-brand-terracotta text-brand-terracotta' : ''}`}
                />
              </button>
            </div>

            {/* Compact Shipping & Pickup Promo Strip (Mobile Above-the-Fold) */}
            <div className="mt-2.5 flex items-center gap-1.5 rounded-sm bg-[#FBF6F0] px-2.5 py-1.5 text-[11px] font-medium text-brand-charcoal lg:hidden">
              <Truck className="h-3.5 w-3.5 shrink-0 text-brand-terracotta" />
              <span className="truncate">
                {storeSettings.deliverySummaryShort || storeSettings.deliveryEstimateLagos} · Free Lekki pickup
              </span>
            </div>
          </div>

          {/* Brand / Category / Badge */}
          <div className="order-2 mt-3.5 flex flex-wrap items-center gap-2 lg:order-1 lg:mt-0">
            <Link
              href={`/shop?brand=${product.brandSlug}`}
              className="rounded-sm bg-surface-warm px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-terracotta transition-colors hover:bg-brand-terracotta hover:text-white"
            >
              {product.brandName}
            </Link>
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted">
              {category?.name} · {product.subCategory}
            </span>
            {product.badge && (
              <span className="rounded-full bg-surface-accent-subtle px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-brand-burnt-orange">
                {product.badge}
              </span>
            )}
          </div>

          {/* Single H1 Title (Compact 1-2 lines on mobile, editorial scale on desktop) */}
          <h1 className="order-3 mt-1.5 line-clamp-2 font-display text-lg font-bold leading-snug tracking-[-0.01em] text-brand-charcoal lg:order-2 lg:mt-2 lg:line-clamp-none lg:text-3xl">
            {product.title}
          </h1>

          {product.tags && product.tags.length > 0 && (
            <div className="order-4 mt-2.5 flex flex-wrap gap-1.5 lg:order-3">
              {product.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-border-subtle bg-[#FDFBF7] px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="order-5">

          <p className="mt-5 text-sm leading-relaxed text-ink-secondary">{product.description}</p>

          {(product.variants.length > 1) && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-ink-secondary">
                {uniqueColors.length > 1
                  ? `${uniqueColors.length} colours available — tap below to choose`
                  : 'Choose your size below'}
              </span>
              {!variantSearchOpen && uniqueColors.length < 5 && product.variants.length < 10 && (
                <button
                  type="button"
                  onClick={() => setVariantSearchOpen(true)}
                  className="inline-flex items-center gap-1 rounded-full border border-border-default bg-surface-warm/60 px-2.5 py-1 text-[11px] font-medium text-brand-charcoal transition-colors hover:border-brand-terracotta hover:text-brand-terracotta"
                >
                  <Search className="h-3 w-3" /> Find colour / size
                </button>
              )}
            </div>
          )}

          {(variantSearchOpen || uniqueColors.length >= 5 || product.variants.length >= 10) && (
            <div className="mt-2.5 rounded-md border border-border-subtle bg-surface-warm/60 p-2.5">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-muted" />
                <input
                  type="text"
                  value={variantSearchQuery}
                  onChange={(e) => setVariantSearchQuery(e.target.value)}
                  placeholder="Type a colour or size (e.g. Black, XL, 42, Navy L)..."
                  aria-label="Search colour or size on this product"
                  className="h-9 w-full rounded-sm border border-border-default bg-white pl-8 pr-8 text-xs text-brand-charcoal placeholder:text-ink-muted focus:border-brand-terracotta focus:outline-none"
                />
                {variantSearchQuery ? (
                  <button
                    type="button"
                    onClick={() => setVariantSearchQuery('')}
                    aria-label="Clear colour or size search"
                    className="absolute right-2 flex h-5 w-5 items-center justify-center rounded-full text-ink-muted hover:bg-surface-warm hover:text-brand-charcoal"
                  >
                    <X className="h-3 w-3" />
                  </button>
                ) : (
                  variantSearchOpen &&
                  uniqueColors.length < 5 &&
                  product.variants.length < 10 && (
                    <button
                      type="button"
                      onClick={() => setVariantSearchOpen(false)}
                      aria-label="Close search"
                      className="absolute right-2 flex h-5 w-5 items-center justify-center rounded-full text-ink-muted hover:bg-surface-warm hover:text-brand-charcoal"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )
                )}
              </div>

              {variantSearchQuery.trim() && (() => {
                const tokens = variantSearchQuery
                  .trim()
                  .toLowerCase()
                  .split(/\s+/)
                  .filter(Boolean);
                const matches = product.variants.filter((v) => {
                  const hay = `${v.colorName} ${v.size} ${v.sku}`.toLowerCase();
                  return tokens.every((tok) => hay.includes(tok));
                });
                return (
                  <div className="mt-2">
                    {matches.length === 0 ? (
                      <p className="text-[11px] text-ink-secondary">
                        No exact match for &ldquo;{variantSearchQuery.trim()}&rdquo;. Clear search to view all options.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {matches.slice(0, 12).map((m) => {
                          const active = m.id === selectedVariant?.id;
                          const out = m.stockQuantity === 0;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              disabled={out}
                              onClick={() => {
                                setSelectedColor(m.colorName);
                                setSelectedVariantId(m.id);
                                const colorImgIdx = product.images.findIndex(
                                  (i) => i.colorName === m.colorName
                                );
                                if (colorImgIdx >= 0) scrollMobileGalleryTo(colorImgIdx);
                                setQuantity(1);
                              }}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                out
                                  ? 'cursor-not-allowed border-border-subtle bg-white/60 text-ink-muted line-through'
                                  : active
                                  ? 'border-brand-terracotta bg-brand-terracotta text-white'
                                  : 'border-border-default bg-white text-brand-charcoal hover:border-brand-terracotta'
                              }`}
                            >
                              <span
                                className="h-2.5 w-2.5 rounded-full border border-black/15"
                                style={{ backgroundColor: m.colorHex }}
                              />
                              <span>
                                {m.colorName} · {m.size}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {uniqueColors.length > 0 && (
            <div className="mt-5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-[0.14em] text-brand-charcoal">
                  Colour
                </span>
                <span className="font-medium text-brand-charcoal">{selectedColor}</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {uniqueColors.map((col) => {
                  const active = col.name === selectedColor;
                  const soldOutAll = col.totalStock === 0;
                  return (
                    <button
                      key={col.name}
                      type="button"
                      onClick={() => handleColorSwitch(col.name)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                        active
                          ? 'border-brand-terracotta bg-surface-accent-subtle text-brand-charcoal ring-1 ring-brand-terracotta/40'
                          : soldOutAll
                          ? 'border-border-subtle bg-surface-warm/60 text-ink-muted'
                          : 'border-border-default bg-white text-ink-secondary hover:border-brand-charcoal'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-border-strong"
                        style={{ backgroundColor: col.hex }}
                      />
                      <span className={soldOutAll && !active ? 'line-through' : ''}>
                        {col.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-6">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-[0.14em] text-brand-charcoal">
                Size
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1 font-medium text-brand-burnt-orange hover:underline"
              >
                <Ruler className="h-3.5 w-3.5" /> Size Guide
              </button>
            </div>

            <div className="mt-2.5 grid grid-cols-5 gap-2">
              {variantsForColor.map((variant) => {
                const active = variant.id === selectedVariant?.id;
                const out = variant.stockQuantity === 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={out}
                    onClick={() => {
                      setSelectedVariantId(variant.id);
                      setQuantity(1);
                    }}
                    className={`flex h-11 items-center justify-center rounded-sm border text-xs font-semibold transition-all ${
                      out
                        ? 'cursor-not-allowed border-border-subtle bg-surface-warm/70 text-ink-muted line-through'
                        : active
                        ? 'border-brand-terracotta bg-brand-terracotta text-brand-porcelain shadow-sm'
                        : 'border-border-default bg-white text-brand-charcoal hover:border-brand-charcoal'
                    }`}
                  >
                    {variant.size}
                  </button>
                );
              })}
            </div>

            {selectedVariant && (
              <div className="mt-2.5 space-y-1.5">
                <p
                  className={`text-xs font-medium ${
                    selectedVariant.stockQuantity === 0
                      ? 'text-status-error'
                      : selectedVariant.stockQuantity <= selectedVariant.lowStockThreshold
                      ? 'text-status-warning'
                      : 'text-status-success'
                  }`}
                >
                  {selectedVariant.stockQuantity === 0
                    ? 'Currently out of stock in this size'
                    : selectedVariant.stockQuantity <= selectedVariant.lowStockThreshold
                    ? `Low stock — only ${selectedVariant.stockQuantity} left in size ${selectedVariant.size}`
                    : `In stock (${selectedVariant.stockQuantity} available) · SKU: ${selectedVariant.sku}`}
                </p>
                {selectedVariant.stockQuantity === 0 && (() => {
                  const otherColorsWithSize = product.variants.filter(
                    (v) =>
                      v.size === selectedVariant.size &&
                      v.colorName !== selectedColor &&
                      v.stockQuantity > 0
                  );
                  if (otherColorsWithSize.length === 0) return null;
                  return (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-secondary">
                      <span>Size {selectedVariant.size} in stock in:</span>
                      {otherColorsWithSize.map((alt) => (
                        <button
                          key={alt.id}
                          type="button"
                          onClick={() => {
                            setSelectedColor(alt.colorName);
                            setSelectedVariantId(alt.id);
                            setQuantity(1);
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-border-default bg-white px-2 py-0.5 text-[11px] font-medium text-brand-charcoal hover:border-brand-terracotta"
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-black/15"
                            style={{ backgroundColor: alt.colorHex }}
                          />
                          {alt.colorName}
                        </button>
                      ))}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          {isPriceOnRequest ? (
            <div className="mt-7 space-y-3">
              <a
                href={whatsappEnquiryHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-brand-terracotta px-6 text-sm font-medium text-brand-porcelain transition-all hover:bg-brand-burnt-orange hover:shadow-terracotta"
              >
                <MessageCircle className="h-4 w-4" />
                Enquire on WhatsApp
              </a>
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-md border border-brand-charcoal text-sm font-medium text-brand-charcoal hover:bg-brand-charcoal hover:text-brand-porcelain"
              >
                <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-brand-terracotta text-brand-terracotta' : ''}`} />
                {isWishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
              </button>
              <p className="border-t border-border-subtle pt-3 text-xs text-ink-secondary">
                Price is provided upon request. Tap <strong>Enquire on WhatsApp</strong> to confirm
                pricing and availability directly with our Lekki store team.
              </p>
            </div>
          ) : (
            <div className="mt-7 space-y-3">
              <div className="flex gap-3">
                <div className="inline-flex h-12 items-center rounded-md border border-border-default bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="h-full px-3.5 text-base font-medium hover:bg-surface-warm"
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(selectedVariant?.stockQuantity ?? 1, q + 1))
                    }
                    aria-label="Increase quantity"
                    className="h-full px-3.5 text-base font-medium hover:bg-surface-warm"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!selectedVariant || selectedVariant.stockQuantity === 0}
                  onClick={handleAddToBag}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-md bg-brand-terracotta px-6 text-sm font-medium text-brand-porcelain transition-all hover:bg-brand-burnt-orange hover:shadow-terracotta disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Add to Bag
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={!selectedVariant || selectedVariant.stockQuantity === 0}
                  onClick={handleQuickBuy}
                  className="flex h-11 items-center justify-center gap-2 rounded-md bg-brand-charcoal px-5 text-xs font-semibold uppercase tracking-[0.1em] text-brand-porcelain transition-colors hover:bg-brand-charcoal/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Quick Buy Now <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className="flex h-11 items-center justify-center gap-2 rounded-md border border-border-default bg-white px-4 text-xs font-semibold uppercase tracking-[0.08em] text-brand-charcoal hover:border-brand-charcoal"
                >
                  <Heart
                    className={`h-4 w-4 ${
                      isWishlisted ? 'fill-brand-terracotta text-brand-terracotta' : ''
                    }`}
                  />
                  {isWishlisted ? 'Wishlisted' : 'Wishlist'}
                </button>
              </div>

              <a
                href={whatsappEnquiryHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 pt-1 text-xs font-medium text-brand-burnt-orange hover:underline"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Ask about sizing or order on WhatsApp
              </a>
            </div>
          )}

          <div className="mt-7 space-y-3 border-t border-border-subtle pt-6 text-xs text-ink-secondary">
            <div className="flex items-start gap-2.5">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-brand-terracotta" />
              <span>
                <strong className="text-brand-charcoal">Home Delivery:</strong>{' '}
                {storeSettings.deliveryEstimateLagos} · {storeSettings.deliveryEstimateNationwide}.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Store className="mt-0.5 h-4 w-4 shrink-0 text-brand-terracotta" />
              <span>
                <strong className="text-brand-charcoal">In-Store Pickup:</strong> Collect free at{' '}
                {pickupLocations[0]
                  ? `${pickupLocations[0].streetAddress}, ${pickupLocations[0].city}, ${pickupLocations[0].state}`
                  : storeSettings.storeAddress}
                .
              </span>
            </div>
            {product.detailsMaterial?.trim() && (
              <div className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-terracotta" />
                <span>
                  <strong className="text-brand-charcoal">Fabric &amp; Fit:</strong>{' '}
                  {product.detailsMaterial}
                </span>
              </div>
            )}
            {product.careInstructions?.trim() && (
              <div className="rounded-sm bg-surface-warm p-3.5">
                <p className="font-semibold text-brand-charcoal">Care Instructions</p>
                <p className="mt-1">{product.careInstructions}</p>
              </div>
            )}
          </div>
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-16 border-t border-border-subtle pt-12">
          <ScrollReveal>
            <h2 className="font-display text-2xl font-semibold text-brand-charcoal">
              Complete the Look
            </h2>
          </ScrollReveal>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 lg:gap-x-6">
            {relatedProducts.map((p, idx) => (
              <ScrollReveal key={p.id} delayMs={idx * 150} durationMs={1150}>
                <ProductCard product={p} />
              </ScrollReveal>
            ))}
          </div>
        </section>
      )}

      {sizeGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setSizeGuideOpen(false)}
        >
          <div
            className="animate-fade-up w-full max-w-lg rounded-lg border border-border-subtle bg-brand-porcelain p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <h2 className="font-display text-lg font-semibold">Pristine Men&apos;s Size Guide</h2>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-sm hover:bg-surface-warm"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-xs text-ink-secondary">
              Standardized menswear measurements across shirts, trousers, and footwear.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border-subtle text-ink-muted">
                    <th className="py-2 pr-4 font-semibold">Size</th>
                    <th className="py-2 pr-4 font-semibold">Chest (in)</th>
                    <th className="py-2 pr-4 font-semibold">Waist (in)</th>
                    <th className="py-2 font-semibold">Footwear (EU)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle tabular-nums">
                  {[
                    ['S', '36 – 38', '30', '40 – 41'],
                    ['M', '38 – 40', '32', '42'],
                    ['L', '40 – 42', '34', '43'],
                    ['XL', '42 – 44', '36', '44'],
                    ['XXL', '44 – 46', '38', '45'],
                  ].map((row) => (
                    <tr key={row[0]}>
                      <td className="py-2 pr-4 font-semibold text-brand-charcoal">{row[0]}</td>
                      <td className="py-2 pr-4 text-ink-secondary">{row[1]}</td>
                      <td className="py-2 pr-4 text-ink-secondary">{row[2]}</td>
                      <td className="py-2 text-ink-secondary">{row[3]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Dark Lightbox with Swipe & Pinch/Tap Zoom */}
      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Product photograph gallery"
          className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white"
        >
          <div className="flex items-center justify-between px-4 py-3 sm:px-6">
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tabular-nums">
              {activeImageIdx + 1} / {product.images.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLightboxZoomed((z) => !z)}
                aria-label={lightboxZoomed ? 'Reset zoom' : 'Zoom in'}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/20"
              >
                {lightboxZoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
                {lightboxZoomed ? '1×' : '2×'}
              </button>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                aria-label="Close zoom"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="relative flex flex-1 items-center overflow-hidden">
            {product.images.length > 1 && activeImageIdx > 0 && (
              <button
                type="button"
                onClick={() => scrollLightboxTo(activeImageIdx - 1)}
                aria-label="Previous photograph"
                className="absolute left-3 z-20 hidden h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 sm:flex"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <div
              ref={lightboxTrackRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                if (el.clientWidth <= 0) return;
                const idx = Math.round(el.scrollLeft / el.clientWidth);
                if (idx !== activeImageIdx && idx >= 0 && idx < product.images.length) {
                  setLightboxZoomed(false);
                  setActiveImageIdx(idx);
                }
              }}
              className="flex h-full w-full snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {product.images.map((img, idx) => (
                <div
                  key={img.id}
                  onClick={() => setLightboxZoomed((z) => !z)}
                  className={`flex h-full w-full shrink-0 snap-center items-center justify-center p-4 ${
                    lightboxZoomed ? 'overflow-auto cursor-zoom-out' : 'overflow-hidden cursor-zoom-in'
                  }`}
                >
                  <img
                    src={optimizeCloudinaryUrl(img.url)}
                    alt={img.alt ?? `${product.title} ${idx + 1}`}
                    style={{ touchAction: 'pinch-zoom' }}
                    className={`max-h-[82vh] max-w-full rounded-sm object-contain transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      lightboxZoomed ? 'scale-[1.85]' : 'scale-100'
                    }`}
                  />
                </div>
              ))}
            </div>

            {product.images.length > 1 && activeImageIdx < product.images.length - 1 && (
              <button
                type="button"
                onClick={() => scrollLightboxTo(activeImageIdx + 1)}
                aria-label="Next photograph"
                className="absolute right-3 z-20 hidden h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 sm:flex"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="flex justify-center gap-2 px-4 py-4">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => scrollLightboxTo(idx)}
                  aria-label={`View photograph ${idx + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === activeImageIdx ? 'w-6 bg-brand-terracotta' : 'w-2 bg-white/35'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Slim Sticky Mobile Bottom Conversion Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-white/95 px-3.5 pt-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] shadow-[0_-8px_28px_-10px_rgba(20,14,10,0.16)] backdrop-blur-lg lg:hidden">
        <div className="mx-auto flex max-w-container items-center gap-2">
          <a
            href={whatsappEnquiryHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border-default bg-white text-[#1E8E4A] transition-colors hover:border-[#25D366]"
          >
            <WhatsAppIcon className="h-5 w-5" />
          </a>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open shopping bag (${cartCount} items)`}
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border-default bg-white text-brand-charcoal transition-colors hover:border-brand-charcoal"
          >
            <ShoppingBag className="h-[18px] w-[18px]" />
            <span
              className={`absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-semibold leading-none text-white tabular-nums ${
                cartCount > 0 ? 'bg-brand-terracotta' : 'bg-brand-charcoal'
              }`}
            >
              {cartCount}
            </span>
          </button>

          {isPriceOnRequest ? (
            <a
              href={whatsappEnquiryHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-brand-terracotta px-4 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:bg-brand-burnt-orange"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span className="truncate">Enquire on WhatsApp</span>
            </a>
          ) : (
            <button
              type="button"
              disabled={!selectedVariant || selectedVariant.stockQuantity === 0}
              onClick={handleAddToBag}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-brand-terracotta px-4 text-xs font-semibold uppercase tracking-[0.1em] text-white transition-colors hover:bg-brand-burnt-orange disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" />
              <span className="truncate tabular-nums">
                {!selectedVariant || selectedVariant.stockQuantity === 0
                  ? 'Out of Stock'
                  : `Add to Bag · ${formatNaira(effectivePrice)}`}
              </span>
            </button>
          )}
        </div>
      </div>

      {videoModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/70 p-4"
          onClick={() => setVideoModalOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-lg bg-brand-charcoal text-brand-porcelain shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-brand-porcelain/15 px-5 py-3.5">
              <span className="text-xs font-semibold uppercase tracking-[0.14em]">
                Product Video Preview
              </span>
              <button type="button" onClick={() => setVideoModalOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            {product.videoUrl ? (
              <video src={product.videoUrl} controls autoPlay className="aspect-video w-full bg-black" />
            ) : (
              <div className="relative flex aspect-video flex-col items-center justify-center bg-surface-dark-elevated p-6 text-center">
                {activeImage?.url && (
                  <StoreImage
                    src={activeImage.url}
                    alt={product.title}
                    sizes="(max-width: 640px) 100vw, 512px"
                    className="object-cover opacity-30"
                  />
                )}
                <div className="relative z-10 max-w-sm">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-terracotta">
                    <Play className="h-6 w-6 fill-current text-brand-porcelain" />
                  </div>
                  <p className="mt-4 text-sm font-semibold">{product.title}</p>
                  <p className="mt-1 text-xs text-brand-porcelain/80">
                    {product.videoCaption ?? 'Product demonstration video preview.'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
