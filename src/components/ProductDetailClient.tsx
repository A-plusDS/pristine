'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  Heart,
  MessageCircle,
  Play,
  Ruler,
  ShoppingBag,
  Store,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import { ProductCard } from '@/components/ProductCard';
import { ScrollReveal } from '@/components/ScrollReveal';
import { StoreImage } from '@/components/StoreImage';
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
    wishlist,
    toggleWishlist,
    addToCart,
    setCartOpen,
  } = useStore();

  const product = getPublicProductBySlug(slug);

  const uniqueColors = useMemo(() => {
    if (!product) return [];
    return Array.from(
      new Map(product.variants.map((v) => [v.colorName, { name: v.colorName, hex: v.colorHex }])).values()
    );
  }, [product]);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);

  useEffect(() => {
    if (!product) return;
    const firstColor = product.variants[0]?.colorName ?? '';
    setSelectedColor(firstColor);
    const firstInStock =
      product.variants.find((v) => v.colorName === firstColor && v.stockQuantity > 0) ??
      product.variants[0];
    setSelectedVariantId(firstInStock?.id ?? '');
    setActiveImageIdx(0);
    setQuantity(1);
  }, [product]);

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

  const handleColorSwitch = (colorName: string) => {
    setSelectedColor(colorName);
    const match =
      product.variants.find((v) => v.colorName === colorName && v.stockQuantity > 0) ??
      product.variants.find((v) => v.colorName === colorName);
    if (match) setSelectedVariantId(match.id);
    const colorImgIdx = product.images.findIndex((i) => i.colorName === colorName);
    if (colorImgIdx >= 0) setActiveImageIdx(colorImgIdx);
    setQuantity(1);
  };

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
    <div className="mx-auto max-w-container px-4 py-8 pb-24 sm:px-6 lg:px-10 lg:py-12 lg:pb-20">
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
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

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-md border border-border-subtle bg-surface-warm">
            {activeImage?.url && (
              <StoreImage
                src={activeImage.url}
                alt={activeImage.alt ?? product.title}
                priority
                sizes="(max-width: 1024px) 100vw, 58vw"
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

        <div className="lg:col-span-5">
          <div className="flex flex-wrap items-center gap-2">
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

          <h1 className="mt-2 font-display text-2xl font-bold tracking-[-0.01em] text-brand-charcoal sm:text-3xl">
            {product.title}
          </h1>

          {product.tags && product.tags.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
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

          <div className="mt-4 border-b border-border-subtle pb-5">
            {product.priceState.mode === 'VISIBLE' ? (
              <div className="flex items-baseline gap-3 tabular-nums">
                <span className="text-2xl font-semibold text-brand-charcoal">
                  {formatNaira(selectedVariant?.priceOverride ?? product.priceState.effectivePrice)}
                </span>
                {!selectedVariant?.priceOverride && product.priceState.salePrice && (
                  <span className="text-base text-ink-muted line-through">
                    {formatNaira(product.priceState.basePrice)}
                  </span>
                )}
              </div>
            ) : (
              <div>
                <span className="inline-flex items-center rounded-sm bg-surface-accent-subtle px-3 py-1.5 text-base font-semibold text-brand-burnt-orange">
                  Price on Request
                </span>
                <p className="mt-2 text-xs text-ink-secondary">
                  Price for this piece is provided directly by our styling team via WhatsApp. Sizes,
                  colours, and live stock availability remain visible below.
                </p>
              </div>
            )}
          </div>

          <p className="mt-5 text-sm leading-relaxed text-ink-secondary">{product.description}</p>

          {uniqueColors.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-[0.14em] text-brand-charcoal">
                  Colour
                </span>
                <span className="text-ink-secondary">{selectedColor}</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {uniqueColors.map((col) => {
                  const active = col.name === selectedColor;
                  return (
                    <button
                      key={col.name}
                      type="button"
                      onClick={() => handleColorSwitch(col.name)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                        active
                          ? 'border-brand-terracotta bg-surface-accent-subtle text-brand-charcoal'
                          : 'border-border-default bg-white text-ink-secondary hover:border-brand-charcoal'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-border-strong"
                        style={{ backgroundColor: col.hex }}
                      />
                      {col.name}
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
              <p
                className={`mt-2.5 text-xs font-medium ${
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

      {relatedProducts.length > 0 && (
        <section className="mt-16 border-t border-border-subtle pt-12">
          <ScrollReveal>
            <h2 className="font-display text-2xl font-semibold text-brand-charcoal">
              Complete the Look
            </h2>
          </ScrollReveal>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 lg:gap-x-6">
            {relatedProducts.map((p, idx) => (
              <ScrollReveal key={p.id} delayMs={idx * 70}>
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
            className="w-full max-w-lg rounded-lg border border-border-subtle bg-brand-porcelain p-6 shadow-lg"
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

      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/85 p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom"
            className="absolute top-5 right-5 flex h-10 w-10 items-center justify-center rounded-full bg-brand-porcelain text-brand-charcoal"
          >
            <X className="h-5 w-5" />
          </button>
          {activeImage?.url && (
            <img
              src={activeImage.url}
              alt={activeImage.alt ?? product.title}
              className="max-h-[88vh] max-w-full rounded-md object-contain"
            />
          )}
        </div>
      )}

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
