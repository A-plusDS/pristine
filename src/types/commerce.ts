export type CategorySlug =
  | 'sets-coords'
  | 'shirts-tops'
  | 'bottoms'
  | 'outerwear'
  | 'tracksuits'
  | 'footwear'
  | 'accessories'
  | 'underwear'
  | (string & {});

export type CollectionSlug = 'new-arrivals' | 'best-sellers' | 'featured' | 'sale' | (string & {});

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'READY_FOR_PICKUP'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUNDED';

export type PaymentStatus = 'UNPAID' | 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';

export type PaymentMethod =
  | 'PAYSTACK'
  | 'FLUTTERWAVE'
  | 'WHATSAPP_ASSISTED'
  | 'BANK_TRANSFER'
  | 'PAY_ON_PICKUP';

export type FulfillmentType = 'HOME_DELIVERY' | 'STORE_PICKUP';

export type DeliveryZoneId = string;

export interface Brand {
  id: string;
  name: string;
  normalizedName: string;
  slug: string;
  logoUrl?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: CategorySlug;
  description: string;
  subCategories: string[];
  imageUrl: string;
  sizeScale: string[];
  displayOrder: number;
  isActive: boolean;
}

export interface Collection {
  id: string;
  name: string;
  slug: CollectionSlug;
  description: string;
  bannerUrl?: string;
  isFeatured: boolean;
}

export interface ProductVariant {
  id: string;
  sku: string;
  barcode?: string;
  size: string;
  colorName: string;
  colorHex: string;
  priceOverride?: number;
  stockQuantity: number;
  lowStockThreshold: number;
  isActive: boolean;
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  colorName?: string;
  isPrimary?: boolean;
}

/**
 * Full administrative product model (matches PostgreSQL `products` + `brands` + `product_variants`).
 * ONLY accessible inside authenticated /admin routes. Never pass directly to public storefront components.
 */
export interface AdminProduct {
  id: string;
  slug: string;
  title: string;
  brandId: string;
  categorySlug: CategorySlug;
  subCategory: string;
  collections: CollectionSlug[];
  tags: string[];
  description: string;
  detailsMaterial: string;
  careInstructions: string;
  basePrice: number;
  salePrice?: number;
  isPriceVisible: boolean;
  isPublished: boolean;
  isFeatured: boolean;
  badge?: string;
  images: ProductImage[];
  hasDemoVideo?: boolean;
  videoCaption?: string;
  videoUrl?: string;
  variants: ProductVariant[];
  createdAt: string;
}

export type PublicPriceState =
  | {
      mode: 'VISIBLE';
      basePrice: number;
      salePrice?: number;
      effectivePrice: number;
    }
  | {
      mode: 'PRICE_ON_REQUEST';
    };

/**
 * Redacted public storefront product model.
 * Hidden prices are NEVER present on this object.
 */
export interface PublicProduct {
  id: string;
  slug: string;
  title: string;
  brandId: string;
  brandName: string;
  brandSlug: string;
  brandIsActive: boolean;
  categorySlug: CategorySlug;
  subCategory: string;
  collections: CollectionSlug[];
  tags: string[];
  description: string;
  detailsMaterial: string;
  careInstructions: string;
  priceState: PublicPriceState;
  isFeatured: boolean;
  badge?: string;
  images: ProductImage[];
  hasDemoVideo?: boolean;
  videoCaption?: string;
  videoUrl?: string;
  variants: ProductVariant[];
  createdAt: string;
}

export interface CartItem {
  productId: string;
  productSlug: string;
  productTitle: string;
  brandName: string;
  variantId: string;
  sku: string;
  size: string;
  colorName: string;
  colorHex: string;
  unitPrice: number;
  imageUrl: string;
  quantity: number;
  maxStock: number;
}

export interface PromoCode {
  id: string;
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING';
  value: number;
  minOrderValue: number;
  usesCount: number;
  maxUses: number;
  isActive: boolean;
  description: string;
}

export interface PromoBannerConfig {
  id?: string;
  eyebrow: string;
  headline: string;
  subtext: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  isActive: boolean;
}

export type HeroPanelFraming = 'auto' | 'cover' | 'contain';

export interface HeroPanelConfig {
  id: string;
  imageUrl: string;
  alt: string;
  framing?: HeroPanelFraming;
}

export interface ShopLookHotspotConfig {
  id: string;
  number: string;
  productSlug: string;
  slotLabel: string;
  styleNote: string;
  topPercent: number;
  leftPercent: number;
}

export interface StorefrontContentConfig {
  hero: {
    headline: string;
    subtext: string;
    ctaLabel: string;
    ctaHref: string;
    panels: HeroPanelConfig[];
  };
  shopTheLook: {
    isActive: boolean;
    layoutMode?: 'collage' | 'flatlay';
    eyebrow: string;
    heading: string;
    imageUrl: string;
    imageAlt: string;
    ctaLabel: string;
    ctaHref: string;
    items: ShopLookHotspotConfig[];
  };
  boutique: {
    eyebrow: string;
    headline: string;
    description: string;
    imageUrl: string;
    imageAlt: string;
  };
}

export interface OrderItem {
  productId: string;
  productTitle: string;
  brandName?: string;
  variantId: string;
  sku: string;
  size: string;
  colorName: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  isGuest: boolean;
  fulfillmentType: FulfillmentType;
  deliveryZone?: DeliveryZoneId;
  shippingAddress?: {
    street: string;
    city: string;
    state: string;
    country: string;
  };
  pickupLocationName?: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  shippingFee: number;
  totalAmount: number;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  customerNotes?: string;
  createdAt: string;
}

export interface StorePickupLocation {
  id: string;
  name: string;
  streetAddress: string;
  city: string;
  state: string;
  phoneContact: string;
  operatingHours: string;
  pickupInstructions: string;
  isActive?: boolean;
}

export interface DeliveryZone {
  id: DeliveryZoneId;
  slug?: string;
  name?: string;
  areasCovered?: string;
  label: string;
  etaNote: string;
  sampleFee: number;
  displayOrder?: number;
  isActive?: boolean;
}

export interface StoreSettings {
  id?: string;
  whatsappNumberRaw: string;
  whatsappDisplay: string;
  supportEmail: string;
  instagramHandle: string;
  instagramUrl: string;
  storeAddress: string;
  deliveryEstimateLagos: string;
  deliveryEstimateNationwide: string;
  deliverySummaryShort: string;
  deliveryConditionsNote: string;
  tickerText: string;
  storefrontContent?: StorefrontContentConfig;
}

export interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  email?: string;
  city: string;
  joinedAt: string;
  orderCount?: number;
  totalSpend?: number;
}

export function normalizeBrandName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function slugifyBrandName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/**
 * Redacting serializer matching the PRD & TRD security rule:
 * strips `basePrice` & `salePrice` completely when `isPriceVisible === false`,
 * and resolves the structured Brand record cleanly.
 */
export function serializePublicProduct(product: AdminProduct, brands: Brand[]): PublicProduct {
  const brand = brands.find((b) => b.id === product.brandId);
  const priceState: PublicPriceState = product.isPriceVisible
    ? {
        mode: 'VISIBLE',
        basePrice: product.basePrice,
        salePrice: product.salePrice,
        effectivePrice: product.salePrice ?? product.basePrice,
      }
    : { mode: 'PRICE_ON_REQUEST' };

  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    brandId: product.brandId,
    brandName: brand?.name ?? 'Pristine',
    brandSlug: brand?.slug ?? 'pristine',
    brandIsActive: brand?.isActive ?? true,
    categorySlug: product.categorySlug,
    subCategory: product.subCategory,
    collections: product.collections,
    tags: product.tags,
    description: product.description,
    detailsMaterial: product.detailsMaterial,
    careInstructions: product.careInstructions,
    priceState,
    isFeatured: product.isFeatured,
    badge: product.badge,
    images: product.images,
    hasDemoVideo: product.hasDemoVideo,
    videoCaption: product.videoCaption,
    videoUrl: product.videoUrl,
    variants: product.isPriceVisible
      ? product.variants
      : product.variants.map((v) => ({ ...v, priceOverride: undefined })),
    createdAt: product.createdAt,
  };
}
