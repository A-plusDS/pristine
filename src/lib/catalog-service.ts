import { revalidateTag, unstable_cache } from 'next/cache';
import {
  CATEGORIES,
  COLLECTIONS,
  DELIVERY_ZONES,
  INITIAL_BRANDS,
  INITIAL_CUSTOMERS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_PROMO_BANNER,
  INITIAL_PROMO_CODES,
  PLACEHOLDER_CATALOG_IMAGE,
  PROTOTYPE_CONFIG,
  STORE_PICKUP_LOCATIONS,
} from '@/data/catalog';
import { releaseExpiredInventoryHolds } from '@/lib/inventory-holds';
import { isUnpaidOnlineCheckout } from '@/lib/order-statuses';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import {
  DEFAULT_STOREFRONT_CONTENT,
  enrichDefaultHeroWithLiveProducts,
  resolveStorefrontContent,
} from '@/lib/storefront-content';
import {
  AdminProduct,
  Brand,
  Category,
  CategorySlug,
  Collection,
  CollectionSlug,
  CustomerRecord,
  DeliveryZone,
  DeliveryZoneId,
  FulfillmentType,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PromoBannerConfig,
  PromoCode,
  PublicProduct,
  serializePublicProduct,
  StorePickupLocation,
  StoreSettings,
} from '@/types/commerce';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  whatsappNumberRaw: PROTOTYPE_CONFIG.whatsappNumberRaw,
  whatsappDisplay: PROTOTYPE_CONFIG.whatsappDisplay,
  supportEmail: PROTOTYPE_CONFIG.supportEmail,
  instagramHandle: PROTOTYPE_CONFIG.instagramHandle,
  instagramUrl: PROTOTYPE_CONFIG.instagramUrl,
  storeAddress: PROTOTYPE_CONFIG.storeAddress,
  deliveryEstimateLagos: PROTOTYPE_CONFIG.deliveryEstimateLagos,
  deliveryEstimateNationwide: PROTOTYPE_CONFIG.deliveryEstimateNationwide,
  deliverySummaryShort: PROTOTYPE_CONFIG.deliverySummaryShort,
  deliveryConditionsNote: PROTOTYPE_CONFIG.deliveryConditionsNote,
  tickerText: PROTOTYPE_CONFIG.tickerText,
  storefrontContent: DEFAULT_STOREFRONT_CONTENT,
};

export interface StorefrontBootstrapData {
  mode: 'database' | 'seed-fallback';
  brands: Brand[];
  activeStorefrontBrands: Brand[];
  categories: Category[];
  collections: Collection[];
  publicProducts: PublicProduct[];
  promoBanner: PromoBannerConfig;
  pickupLocations: StorePickupLocation[];
  deliveryZones: DeliveryZone[];
  storeSettings: StoreSettings;
}

export interface AdminBootstrapData {
  mode: 'database' | 'seed-fallback';
  brands: Brand[];
  categories: Category[];
  collections: Collection[];
  adminProducts: AdminProduct[];
  orders: Order[];
  customers: CustomerRecord[];
  promoBanner: PromoBannerConfig;
  promoCodes: PromoCode[];
  pickupLocations: StorePickupLocation[];
  deliveryZones: DeliveryZone[];
  storeSettings: StoreSettings;
}

export function mapPrismaDeliveryZone(z: {
  id: string;
  slug: string;
  name: string;
  areasCovered: string;
  fee: { toNumber: () => number } | number;
  etaNote: string;
  displayOrder: number;
  isActive: boolean;
}): DeliveryZone {
  const sampleFee = typeof z.fee === 'number' ? z.fee : z.fee.toNumber();
  return {
    id: z.id,
    slug: z.slug,
    name: z.name,
    areasCovered: z.areasCovered,
    label: z.areasCovered ? `${z.name} (${z.areasCovered})` : z.name,
    etaNote: z.etaNote,
    sampleFee,
    displayOrder: z.displayOrder,
    isActive: z.isActive,
  };
}

async function readStorefrontContentFromDb() {
  try {
    const rows = await prisma.$queryRaw<{ storefront_content_json: unknown }[]>`
      SELECT storefront_content_json FROM store_settings LIMIT 1
    `;
    return resolveStorefrontContent(rows[0]?.storefront_content_json);
  } catch {
    return DEFAULT_STOREFRONT_CONTENT;
  }
}

function mapPrismaStoreSettings(
  s: {
    id: string;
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
  } | null,
  storefrontContent = DEFAULT_STOREFRONT_CONTENT
): StoreSettings {
  if (!s) return { ...DEFAULT_STORE_SETTINGS, storefrontContent };
  return {
    id: s.id,
    whatsappNumberRaw: s.whatsappNumberRaw,
    whatsappDisplay: s.whatsappDisplay,
    supportEmail: s.supportEmail,
    instagramHandle: s.instagramHandle,
    instagramUrl: s.instagramUrl,
    storeAddress: s.storeAddress,
    deliveryEstimateLagos: s.deliveryEstimateLagos,
    deliveryEstimateNationwide: s.deliveryEstimateNationwide,
    deliverySummaryShort: s.deliverySummaryShort,
    deliveryConditionsNote: s.deliveryConditionsNote,
    tickerText: s.tickerText,
    storefrontContent,
  };
}

function mapPrismaBrand(b: {
  id: string;
  name: string;
  normalizedName: string;
  slug: string;
  logoUrl: string | null;
  isActive: boolean;
  createdAt: Date;
}): Brand {
  return {
    id: b.id,
    name: b.name,
    normalizedName: b.normalizedName,
    slug: b.slug,
    logoUrl: b.logoUrl ?? undefined,
    isActive: b.isActive,
    createdAt: b.createdAt.toISOString(),
  };
}

function mapPrismaProduct(p: {
  id: string;
  slug: string;
  title: string;
  brandId: string;
  subCategory: string;
  description: string;
  detailsMaterial: string;
  careInstructions: string;
  tags: string[];
  basePrice: { toNumber: () => number } | number;
  salePrice: { toNumber: () => number } | number | null;
  isPriceVisible: boolean;
  isPublished: boolean;
  isFeatured: boolean;
  badge: string | null;
  hasDemoVideo: boolean;
  videoCaption: string | null;
  videoUrl: string | null;
  createdAt: Date;
  category: { slug: string };
  collections: { collection: { slug: string } }[];
  images: {
    id: string;
    imageUrl: string;
    altText: string | null;
    colorName: string | null;
    isPrimary: boolean;
  }[];
  variants: {
    id: string;
    sku: string;
    barcode: string | null;
    size: string;
    colorName: string;
    colorHex: string;
    priceOverride: { toNumber: () => number } | number | null;
    stockQuantity: number;
    lowStockThreshold: number;
    isActive: boolean;
  }[];
}): AdminProduct {
  const toNum = (v: { toNumber: () => number } | number) =>
    typeof v === 'number' ? v : v.toNumber();

  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    brandId: p.brandId,
    categorySlug: p.category.slug as CategorySlug,
    subCategory: p.subCategory,
    collections: p.collections.map((c) => c.collection.slug as CollectionSlug),
    tags: p.tags,
    description: p.description,
    detailsMaterial: p.detailsMaterial,
    careInstructions: p.careInstructions,
    basePrice: toNum(p.basePrice),
    salePrice: p.salePrice !== null ? toNum(p.salePrice) : undefined,
    isPriceVisible: p.isPriceVisible,
    isPublished: p.isPublished,
    isFeatured: p.isFeatured,
    badge: p.badge ?? undefined,
    hasDemoVideo: p.hasDemoVideo,
    videoCaption: p.videoCaption ?? undefined,
    videoUrl: p.videoUrl ?? undefined,
    images: p.images.map((img) => ({
      id: img.id,
      url: img.imageUrl,
      alt: img.altText ?? p.title,
      colorName: img.colorName ?? undefined,
      isPrimary: img.isPrimary,
    })),
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      barcode: v.barcode ?? undefined,
      size: v.size,
      colorName: v.colorName,
      colorHex: v.colorHex,
      priceOverride:
        v.priceOverride !== null && v.priceOverride !== undefined
          ? toNum(v.priceOverride)
          : undefined,
      stockQuantity: v.stockQuantity,
      lowStockThreshold: v.lowStockThreshold,
      isActive: v.isActive,
    })),
    createdAt: p.createdAt.toISOString(),
  };
}

export function mapPrismaOrder(o: {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  isGuest: boolean;
  fulfillmentType: string;
  deliveryZone: string | null;
  shippingAddressJson: unknown;
  pickupLocationName: string | null;
  couponCode: string | null;
  subtotal: { toNumber: () => number } | number;
  discountAmount: { toNumber: () => number } | number;
  shippingFee: { toNumber: () => number } | number;
  totalAmount: { toNumber: () => number } | number;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  customerNotes: string | null;
  createdAt: Date;
  items: {
    productId: string;
    productTitle: string;
    brandName: string | null;
    variantId: string;
    sku: string;
    variantSize: string;
    variantColor: string;
    imageUrl: string;
    unitPrice: { toNumber: () => number } | number;
    quantity: number;
    totalPrice: { toNumber: () => number } | number;
  }[];
}): Order {
  const toNum = (v: { toNumber: () => number } | number) =>
    typeof v === 'number' ? v : v.toNumber();
  const addr = o.shippingAddressJson as Order['shippingAddress'] | null;

  return {
    id: o.id,
    orderNumber: o.orderNumber,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    customerEmail: o.customerEmail ?? undefined,
    isGuest: o.isGuest,
    fulfillmentType: o.fulfillmentType as FulfillmentType,
    deliveryZone: (o.deliveryZone as DeliveryZoneId | null) ?? undefined,
    shippingAddress: addr ?? undefined,
    pickupLocationName: o.pickupLocationName ?? undefined,
    couponCode: o.couponCode ?? undefined,
    subtotal: toNum(o.subtotal),
    discountAmount: toNum(o.discountAmount),
    shippingFee: toNum(o.shippingFee),
    totalAmount: toNum(o.totalAmount),
    orderStatus: o.orderStatus as OrderStatus,
    paymentStatus: o.paymentStatus as PaymentStatus,
    paymentMethod: o.paymentMethod as PaymentMethod,
    customerNotes: o.customerNotes ?? undefined,
    createdAt: o.createdAt.toISOString(),
    items: o.items.map((item) => ({
      productId: item.productId,
      productTitle: item.productTitle,
      brandName: item.brandName ?? undefined,
      variantId: item.variantId,
      sku: item.sku,
      size: item.variantSize,
      colorName: item.variantColor,
      imageUrl: item.imageUrl,
      unitPrice: toNum(item.unitPrice),
      quantity: item.quantity,
      totalPrice: toNum(item.totalPrice),
    })),
  };
}

export function revalidateStorefrontCache(): void {
  try {
    revalidateTag('storefront');
  } catch {
    // Ignore outside Next.js request lifecycle (e.g. unit tests or CLI scripts)
  }
}

async function queryStorefrontBootstrap(): Promise<StorefrontBootstrapData> {
  const [
    dbBrands,
    dbCategories,
    dbCollections,
    dbProducts,
    dbBanner,
    dbPickups,
    dbZones,
    dbSettings,
    storefrontContent,
  ] = await Promise.all([
    prisma.brand.findMany({ orderBy: { name: 'asc' } }),
    prisma.category.findMany({ where: { isActive: true }, orderBy: { displayOrder: 'asc' } }),
    prisma.collection.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.product.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: 'desc' },
      include: {
        category: { select: { slug: true } },
        collections: { include: { collection: { select: { slug: true } } } },
        images: { orderBy: { displayOrder: 'asc' } },
        variants: { where: { isActive: true }, orderBy: { createdAt: 'asc' } },
      },
    }),
    prisma.promoBanner.findFirst(),
    prisma.storePickupLocation.findMany({ where: { isActive: true } }),
    prisma.deliveryZone.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    }),
    prisma.storeSettings.findFirst(),
    readStorefrontContentFromDb(),
  ]);

  const brands = dbBrands.map(mapPrismaBrand);
  const publicProducts = dbProducts
    .map(mapPrismaProduct)
    .map((p) => serializePublicProduct(p, brands));

  const usedBrandIds = new Set(publicProducts.map((p) => p.brandId));
  const activeStorefrontBrands = brands
    .filter((b) => b.isActive && usedBrandIds.has(b.id))
    .sort((a, b) => a.name.localeCompare(b.name));

  const enrichedStorefrontContent = enrichDefaultHeroWithLiveProducts(
    storefrontContent,
    publicProducts
  );

  return {
    mode: 'database',
    brands,
    activeStorefrontBrands,
    categories:
      dbCategories.length > 0
        ? dbCategories.map((c) => ({
            id: c.id,
            name: c.name,
            slug: c.slug as CategorySlug,
            description: c.description ?? '',
            subCategories: c.subCategories,
            imageUrl: c.imageUrl ?? PLACEHOLDER_CATALOG_IMAGE,
            sizeScale: c.sizeScale,
            displayOrder: c.displayOrder,
            isActive: c.isActive,
          }))
        : CATEGORIES,
    collections:
      dbCollections.length > 0
        ? dbCollections.map((c) => ({
            id: c.id,
            name: c.name,
            slug: c.slug as CollectionSlug,
            description: c.description ?? '',
            bannerUrl: c.bannerUrl ?? PLACEHOLDER_CATALOG_IMAGE,
            isFeatured: c.isFeatured,
          }))
        : COLLECTIONS,
    publicProducts,
    promoBanner: dbBanner
      ? {
          id: dbBanner.id,
          eyebrow: dbBanner.eyebrow,
          headline: dbBanner.headline,
          subtext: dbBanner.subtext,
          ctaLabel: dbBanner.ctaLabel,
          ctaHref: dbBanner.ctaHref,
          imageUrl: dbBanner.imageUrl,
          isActive: dbBanner.isActive,
        }
      : INITIAL_PROMO_BANNER,
    pickupLocations:
      dbPickups.length > 0
        ? dbPickups.map((loc) => ({
            id: loc.id,
            name: loc.name,
            streetAddress: loc.streetAddress,
            city: loc.city,
            state: loc.state,
            phoneContact: loc.phoneContact,
            operatingHours: loc.operatingHours,
            pickupInstructions: loc.pickupInstructions,
            isActive: loc.isActive,
          }))
        : STORE_PICKUP_LOCATIONS,
    deliveryZones: dbZones.length > 0 ? dbZones.map(mapPrismaDeliveryZone) : DELIVERY_ZONES,
    storeSettings: mapPrismaStoreSettings(dbSettings, enrichedStorefrontContent),
  };
}

const getCachedStorefrontBootstrap = unstable_cache(
  async () => queryStorefrontBootstrap(),
  ['storefront-bootstrap-v1'],
  { tags: ['storefront'], revalidate: 60 }
);

export async function getStorefrontBootstrap(): Promise<StorefrontBootstrapData> {
  if (!isDatabaseConfigured()) {
    const publicProducts = INITIAL_PRODUCTS.filter((p) => p.isPublished).map((p) =>
      serializePublicProduct(p, INITIAL_BRANDS)
    );
    const usedBrandIds = new Set(publicProducts.map((p) => p.brandId));
    const activeStorefrontBrands = INITIAL_BRANDS.filter(
      (b) => b.isActive && usedBrandIds.has(b.id)
    ).sort((a, b) => a.name.localeCompare(b.name));

    return {
      mode: 'seed-fallback',
      brands: INITIAL_BRANDS,
      activeStorefrontBrands,
      categories: CATEGORIES,
      collections: COLLECTIONS,
      publicProducts,
      promoBanner: INITIAL_PROMO_BANNER,
      pickupLocations: STORE_PICKUP_LOCATIONS,
      deliveryZones: DELIVERY_ZONES,
      storeSettings: DEFAULT_STORE_SETTINGS,
    };
  }

  return getCachedStorefrontBootstrap();
}

export async function getAdminBootstrap(): Promise<AdminBootstrapData> {
  if (!isDatabaseConfigured()) {
    return {
      mode: 'seed-fallback',
      brands: INITIAL_BRANDS,
      categories: CATEGORIES,
      collections: COLLECTIONS,
      adminProducts: INITIAL_PRODUCTS,
      orders: INITIAL_ORDERS,
      customers: INITIAL_CUSTOMERS,
      promoBanner: INITIAL_PROMO_BANNER,
      promoCodes: INITIAL_PROMO_CODES,
      pickupLocations: STORE_PICKUP_LOCATIONS,
      deliveryZones: DELIVERY_ZONES,
      storeSettings: DEFAULT_STORE_SETTINGS,
    };
  }

  await releaseExpiredInventoryHolds().catch(() => 0);

  const [
    dbBrands,
    dbCategories,
    dbCollections,
    dbProducts,
    dbOrders,
    dbBanner,
    dbCoupons,
    dbPickups,
    dbZones,
    dbSettings,
    storefrontContent,
  ] = await Promise.all([
    prisma.brand.findMany({ orderBy: { name: 'asc' } }),
    prisma.category.findMany({ orderBy: { displayOrder: 'asc' } }),
    prisma.collection.findMany({ orderBy: { createdAt: 'asc' } }),
    prisma.product.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        category: { select: { slug: true } },
        collections: { include: { collection: { select: { slug: true } } } },
        images: { orderBy: { displayOrder: 'asc' } },
        variants: { orderBy: { createdAt: 'asc' } },
      },
    }),
    prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    }),
    prisma.promoBanner.findFirst(),
    prisma.coupon.findMany({ orderBy: { code: 'asc' } }),
    prisma.storePickupLocation.findMany({ orderBy: { name: 'asc' } }),
    prisma.deliveryZone.findMany({ orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }] }),
    prisma.storeSettings.findFirst(),
    readStorefrontContentFromDb(),
  ]);

  const orders = dbOrders.map(mapPrismaOrder);

  // Derive phone-first customer directory only from confirmed/paid/WhatsApp orders
  const custMap = new Map<string, CustomerRecord>();
  for (const o of orders) {
    if (isUnpaidOnlineCheckout(o)) continue;
    const key = o.customerPhone.replace(/\D/g, '') || o.customerName.toLowerCase();
    const existing = custMap.get(key);
    if (!existing) {
      custMap.set(key, {
        id: `cust-${key}`,
        name: o.customerName,
        phone: o.customerPhone,
        email: o.customerEmail,
        city: o.shippingAddress?.city || 'Lagos',
        joinedAt: o.createdAt.slice(0, 10),
        orderCount: 1,
        totalSpend: o.totalAmount,
      });
    } else {
      existing.orderCount = (existing.orderCount ?? 0) + 1;
      existing.totalSpend = (existing.totalSpend ?? 0) + o.totalAmount;
    }
  }

  const mappedAdminProducts = dbProducts.map(mapPrismaProduct);
  const enrichedAdminStorefrontContent = enrichDefaultHeroWithLiveProducts(
    storefrontContent,
    mappedAdminProducts.filter((p) => p.isPublished)
  );

  return {
    mode: 'database',
    brands: dbBrands.map(mapPrismaBrand),
    categories:
      dbCategories.length > 0
        ? dbCategories.map((c) => ({
            id: c.id,
            name: c.name,
            slug: c.slug as CategorySlug,
            description: c.description ?? '',
            subCategories: c.subCategories,
            imageUrl: c.imageUrl ?? PLACEHOLDER_CATALOG_IMAGE,
            sizeScale: c.sizeScale,
            displayOrder: c.displayOrder,
            isActive: c.isActive,
          }))
        : CATEGORIES,
    collections:
      dbCollections.length > 0
        ? dbCollections.map((c) => ({
            id: c.id,
            name: c.name,
            slug: c.slug as CollectionSlug,
            description: c.description ?? '',
            bannerUrl: c.bannerUrl ?? PLACEHOLDER_CATALOG_IMAGE,
            isFeatured: c.isFeatured,
          }))
        : COLLECTIONS,
    adminProducts: mappedAdminProducts,
    orders,
    customers: Array.from(custMap.values()),
    promoBanner: dbBanner
      ? {
          id: dbBanner.id,
          eyebrow: dbBanner.eyebrow,
          headline: dbBanner.headline,
          subtext: dbBanner.subtext,
          ctaLabel: dbBanner.ctaLabel,
          ctaHref: dbBanner.ctaHref,
          imageUrl: dbBanner.imageUrl,
          isActive: dbBanner.isActive,
        }
      : INITIAL_PROMO_BANNER,
    promoCodes: dbCoupons.map((c) => ({
      id: c.id,
      code: c.code,
      discountType: c.discountType,
      value: c.value.toNumber(),
      minOrderValue: c.minOrderValue.toNumber(),
      usesCount: c.usesCount,
      maxUses: c.maxUses ?? 0,
      isActive: c.isActive,
      description: c.description,
    })),
    pickupLocations:
      dbPickups.length > 0
        ? dbPickups.map((loc) => ({
            id: loc.id,
            name: loc.name,
            streetAddress: loc.streetAddress,
            city: loc.city,
            state: loc.state,
            phoneContact: loc.phoneContact,
            operatingHours: loc.operatingHours,
            pickupInstructions: loc.pickupInstructions,
            isActive: loc.isActive,
          }))
        : STORE_PICKUP_LOCATIONS,
    deliveryZones: dbZones.length > 0 ? dbZones.map(mapPrismaDeliveryZone) : DELIVERY_ZONES,
    storeSettings: mapPrismaStoreSettings(dbSettings, enrichedAdminStorefrontContent),
  };
}
