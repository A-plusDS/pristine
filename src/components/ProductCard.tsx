'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, MessageCircle } from 'lucide-react';
import { StoreImage } from '@/components/StoreImage';
import { buildWhatsAppEnquiryUrl, formatNaira, useStore } from '@/store/useStore';
import { PublicProduct } from '@/types/commerce';

interface ProductCardProps {
  product: PublicProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const { wishlist, toggleWishlist, openQuickBuy } = useStore();
  const [heartPop, setHeartPop] = useState(false);

  const isWishlisted = wishlist.includes(product.id);
  const primaryImage = product.images.find((img) => img.isPrimary) ?? product.images[0];
  const secondaryImage = product.images[1];

  const uniqueColors = Array.from(
    new Map(product.variants.map((v) => [v.colorName, { name: v.colorName, hex: v.colorHex }])).values()
  );

  const totalStock = product.variants.reduce((sum, v) => sum + v.stockQuantity, 0);
  const isOutOfStock = totalStock === 0;
  const isPriceOnRequest = product.priceState.mode === 'PRICE_ON_REQUEST';

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setHeartPop(true);
    toggleWishlist(product.id);
    setTimeout(() => setHeartPop(false), 480);
  };

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F6F6F6]">
        <Link href={`/product/${product.slug}`} className="relative block h-full w-full">
          {primaryImage && (
            <StoreImage
              src={primaryImage.url}
              alt={primaryImage.alt}
              sizes="(max-width: 768px) 50vw, 25vw"
              className={`object-cover object-top transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06] ${
                secondaryImage ? 'group-hover:opacity-0' : ''
              }`}
            />
          )}
          {secondaryImage && (
            <StoreImage
              src={secondaryImage.url}
              alt={secondaryImage.alt}
              sizes="(max-width: 768px) 50vw, 25vw"
              className="object-cover object-top opacity-0 transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06] group-hover:opacity-100"
            />
          )}
        </Link>

        {(isOutOfStock || (!isPriceOnRequest && product.badge === 'Sale')) && (
          <span
            className={`pointer-events-none absolute top-2 left-2 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-white sm:top-3 sm:left-3 sm:px-2 sm:text-[10px] ${
              isOutOfStock ? 'bg-brand-charcoal' : 'bg-brand-terracotta'
            }`}
          >
            {isOutOfStock ? 'Sold Out' : 'Sale'}
          </span>
        )}

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWishlisted ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`}
          className={`absolute top-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-brand-charcoal backdrop-blur-[2px] transition-colors hover:text-brand-terracotta sm:top-2.5 sm:right-2.5 sm:bg-transparent sm:backdrop-blur-none ${
            heartPop ? 'animate-pop' : ''
          }`}
        >
          <Heart
            strokeWidth={1.7}
            className={`h-[16px] w-[16px] sm:h-[18px] sm:w-[18px] ${
              isWishlisted ? 'fill-brand-terracotta text-brand-terracotta' : ''
            }`}
          />
        </button>

        <div className="absolute inset-x-0 bottom-0 hidden translate-y-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0 sm:block">
          {isPriceOnRequest ? (
            <a
              href={buildWhatsAppEnquiryUrl(product.title, product.slug)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-10 w-full items-center justify-center gap-2 bg-brand-charcoal/95 text-[11px] font-medium uppercase tracking-[0.14em] text-white transition-colors duration-200 hover:bg-brand-terracotta"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Enquire on WhatsApp
            </a>
          ) : (
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => openQuickBuy(product.id)}
              className="flex h-10 w-full items-center justify-center border-t border-border-subtle bg-white/95 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-charcoal transition-colors duration-200 hover:border-brand-terracotta hover:bg-brand-terracotta hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isOutOfStock ? 'Out of Stock' : 'Quick Buy'}
            </button>
          )}
        </div>
      </div>

      <div className="mt-2 flex flex-1 flex-col justify-between gap-1 sm:mt-3 sm:gap-1.5">
        <div>
          <p className="truncate text-[9.5px] font-semibold uppercase tracking-[0.15em] text-ink-muted sm:text-[10px]">
            {product.brandName}
          </p>
          <Link
            href={`/product/${product.slug}`}
            className="mt-0.5 line-clamp-2 min-h-[2.15rem] text-[12.5px] font-medium leading-[1.3] text-brand-charcoal transition-colors duration-200 hover:text-brand-burnt-orange sm:min-h-[2.4rem] sm:text-[13.5px] sm:leading-[1.35]"
          >
            {product.title}
          </Link>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          {product.priceState.mode === 'VISIBLE' ? (
            <div className="flex flex-wrap items-baseline gap-1.5 tabular-nums">
              <span className="text-[12.5px] font-semibold text-brand-charcoal sm:text-[13.5px] sm:font-medium">
                {formatNaira(product.priceState.effectivePrice)}
              </span>
              {product.priceState.salePrice && (
                <span className="text-[11px] text-ink-muted line-through sm:text-xs">
                  {formatNaira(product.priceState.basePrice)}
                </span>
              )}
            </div>
          ) : (
            <span className="text-[11.5px] font-medium text-brand-burnt-orange sm:text-[12.5px]">
              Price on Request
            </span>
          )}

          {uniqueColors.length > 1 && (
            <div className="hidden items-center gap-1 sm:flex" aria-label="Available colours">
              {uniqueColors.map((col) => (
                <span
                  key={col.name}
                  title={col.name}
                  className="h-2.5 w-2.5 rounded-full border border-black/20"
                  style={{ backgroundColor: col.hex }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="mt-1 sm:hidden">
          {isPriceOnRequest ? (
            <a
              href={buildWhatsAppEnquiryUrl(product.title, product.slug)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-brand-burnt-orange underline underline-offset-4"
            >
              Enquire on WhatsApp
            </a>
          ) : (
            !isOutOfStock && (
              <button
                type="button"
                onClick={() => openQuickBuy(product.id)}
                className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-brand-charcoal underline underline-offset-4 active:text-brand-terracotta"
              >
                Quick Buy
              </button>
            )
          )}
        </div>
      </div>
    </article>
  );
}
