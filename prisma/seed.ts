import { PrismaClient, Prisma } from '@prisma/client';
import {
  CATEGORIES,
  COLLECTIONS,
  DELIVERY_ZONES,
  INITIAL_BRANDS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_PROMO_BANNER,
  INITIAL_PROMO_CODES,
  PROTOTYPE_CONFIG,
  STORE_PICKUP_LOCATIONS,
} from '../src/data/catalog';
import { normalizeBrandName } from '../src/types/commerce';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Pristine Fashion Closet PostgreSQL database...');

  // 1. Categories
  const categoryIdBySlug = new Map<string, string>();
  for (const cat of CATEGORIES) {
    const row = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        subCategories: cat.subCategories,
        sizeScale: cat.sizeScale,
        imageUrl: cat.imageUrl,
        displayOrder: cat.displayOrder,
        isActive: cat.isActive,
      },
      create: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        subCategories: cat.subCategories,
        sizeScale: cat.sizeScale,
        imageUrl: cat.imageUrl,
        displayOrder: cat.displayOrder,
        isActive: cat.isActive,
      },
    });
    categoryIdBySlug.set(cat.slug, row.id);
  }

  // 2. Collections
  const collectionIdBySlug = new Map<string, string>();
  for (const col of COLLECTIONS) {
    const row = await prisma.collection.upsert({
      where: { slug: col.slug },
      update: {
        name: col.name,
        description: col.description,
        bannerUrl: col.bannerUrl ?? null,
        isFeatured: col.isFeatured,
      },
      create: {
        name: col.name,
        slug: col.slug,
        description: col.description,
        bannerUrl: col.bannerUrl ?? null,
        isFeatured: col.isFeatured,
      },
    });
    collectionIdBySlug.set(col.slug, row.id);
  }

  // 3. Brands
  const brandIdBySeedId = new Map<string, string>();
  for (const b of INITIAL_BRANDS) {
    const normalized = normalizeBrandName(b.name);
    const row = await prisma.brand.upsert({
      where: { normalizedName: normalized },
      update: {
        name: b.name,
        slug: b.slug,
        logoUrl: b.logoUrl ?? null,
        isActive: b.isActive,
      },
      create: {
        name: b.name,
        normalizedName: normalized,
        slug: b.slug,
        logoUrl: b.logoUrl ?? null,
        isActive: b.isActive,
      },
    });
    brandIdBySeedId.set(b.id, row.id);
  }

  // 4. Store Pickup Location
  for (const loc of STORE_PICKUP_LOCATIONS) {
    const existing = await prisma.storePickupLocation.findFirst({
      where: { name: loc.name },
    });
    if (!existing) {
      await prisma.storePickupLocation.create({
        data: {
          name: loc.name,
          streetAddress: loc.streetAddress,
          city: loc.city,
          state: loc.state,
          phoneContact: loc.phoneContact,
          operatingHours: loc.operatingHours,
          pickupInstructions: loc.pickupInstructions,
          isActive: true,
        },
      });
    }
  }

  // 4b. Approved Delivery Zones & Charges
  for (const [idx, zone] of DELIVERY_ZONES.entries()) {
    const slug = zone.slug ?? zone.id;
    await prisma.deliveryZone.upsert({
      where: { slug },
      update: {
        name: zone.name ?? zone.label,
        areasCovered: zone.areasCovered ?? '',
        fee: new Prisma.Decimal(zone.sampleFee),
        etaNote: zone.etaNote,
        displayOrder: zone.displayOrder ?? idx + 1,
        isActive: zone.isActive ?? true,
      },
      create: {
        slug,
        name: zone.name ?? zone.label,
        areasCovered: zone.areasCovered ?? '',
        fee: new Prisma.Decimal(zone.sampleFee),
        etaNote: zone.etaNote,
        displayOrder: zone.displayOrder ?? idx + 1,
        isActive: zone.isActive ?? true,
      },
    });
  }

  // 4c. Store Settings singleton
  const existingSettings = await prisma.storeSettings.findFirst();
  if (!existingSettings) {
    await prisma.storeSettings.create({
      data: {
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
      },
    });
  }

  // 5. Promo Banner
  const existingBanner = await prisma.promoBanner.findFirst();
  if (!existingBanner) {
    await prisma.promoBanner.create({
      data: {
        eyebrow: INITIAL_PROMO_BANNER.eyebrow,
        headline: INITIAL_PROMO_BANNER.headline,
        subtext: INITIAL_PROMO_BANNER.subtext,
        ctaLabel: INITIAL_PROMO_BANNER.ctaLabel,
        ctaHref: INITIAL_PROMO_BANNER.ctaHref,
        imageUrl: INITIAL_PROMO_BANNER.imageUrl,
        isActive: INITIAL_PROMO_BANNER.isActive,
      },
    });
  }

  // 6. Starter Products + Variants + Images + Collections (idempotent by slug; preserves admin edits)
  const variantIdBySku = new Map<string, { id: string; productId: string }>();
  for (const prod of INITIAL_PRODUCTS) {
    const categoryId = categoryIdBySlug.get(prod.categorySlug);
    const brandId = brandIdBySeedId.get(prod.brandId);
    if (!categoryId || !brandId) continue;

    const existingProduct = await prisma.product.findUnique({ where: { slug: prod.slug } });
    let productId: string;

    if (!existingProduct) {
      const created = await prisma.product.create({
        data: {
          slug: prod.slug,
          title: prod.title,
          brandId,
          categoryId,
          subCategory: prod.subCategory,
          description: prod.description,
          detailsMaterial: prod.detailsMaterial,
          careInstructions: prod.careInstructions,
          tags: prod.tags,
          basePrice: new Prisma.Decimal(prod.basePrice),
          salePrice: prod.salePrice !== undefined ? new Prisma.Decimal(prod.salePrice) : null,
          isPriceVisible: prod.isPriceVisible,
          isPublished: prod.isPublished,
          isFeatured: prod.isFeatured,
          badge: prod.badge ?? null,
          hasDemoVideo: Boolean(prod.hasDemoVideo),
          videoCaption: prod.videoCaption ?? null,
          images: {
            create: prod.images.map((img, idx) => ({
              imageUrl: img.url,
              altText: img.alt,
              colorName: img.colorName ?? null,
              displayOrder: idx,
              isPrimary: Boolean(img.isPrimary ?? idx === 0),
            })),
          },
          variants: {
            create: prod.variants.map((v) => ({
              sku: v.sku,
              size: v.size,
              colorName: v.colorName,
              colorHex: v.colorHex,
              stockQuantity: v.stockQuantity,
              lowStockThreshold: v.lowStockThreshold,
              isActive: v.isActive,
            })),
          },
          collections: {
            create: prod.collections
              .map((colSlug) => collectionIdBySlug.get(colSlug))
              .filter((id): id is string => Boolean(id))
              .map((collectionId) => ({ collectionId })),
          },
        },
        include: { variants: true },
      });
      productId = created.id;
      for (const v of created.variants) {
        variantIdBySku.set(v.sku, { id: v.id, productId });
      }
    } else {
      productId = existingProduct.id;
      const variants = await prisma.productVariant.findMany({ where: { productId } });
      for (const v of variants) {
        variantIdBySku.set(v.sku, { id: v.id, productId });
      }
    }
  }

  const seedDemoData = process.env.SEED_DEMO_DATA === 'true';

  if (seedDemoData) {
    // 7. Demo Coupons
    for (const promo of INITIAL_PROMO_CODES) {
      await prisma.coupon.upsert({
        where: { code: promo.code },
        update: {},
        create: {
          code: promo.code,
          discountType: promo.discountType,
          value: new Prisma.Decimal(promo.value),
          minOrderValue: new Prisma.Decimal(promo.minOrderValue),
          usesCount: promo.usesCount,
          maxUses: promo.maxUses,
          description: promo.description,
          isActive: promo.isActive,
        },
      });
    }

    // 8. Demo Sample Orders (idempotent by orderNumber)
    for (const ord of INITIAL_ORDERS) {
      const exists = await prisma.order.findUnique({ where: { orderNumber: ord.orderNumber } });
      if (exists) continue;

      const resolvedItems = ord.items
        .map((item) => {
          const match = variantIdBySku.get(item.sku);
          if (!match) return null;
          return {
            variantId: match.id,
            productId: match.productId,
            productTitle: item.productTitle,
            brandName: item.brandName ?? null,
            sku: item.sku,
            variantSize: item.size,
            variantColor: item.colorName,
            imageUrl: item.imageUrl,
            unitPrice: new Prisma.Decimal(item.unitPrice),
            quantity: item.quantity,
            totalPrice: new Prisma.Decimal(item.totalPrice),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      if (resolvedItems.length === 0) continue;

      await prisma.order.create({
        data: {
          orderNumber: ord.orderNumber,
          customerName: ord.customerName,
          customerPhone: ord.customerPhone,
          customerEmail: ord.customerEmail ?? null,
          isGuest: ord.isGuest,
          fulfillmentType: ord.fulfillmentType,
          deliveryZone: ord.deliveryZone ?? null,
          shippingAddressJson: ord.shippingAddress ?? Prisma.JsonNull,
          pickupLocationName: ord.pickupLocationName ?? null,
          couponCode: ord.couponCode ?? null,
          subtotal: new Prisma.Decimal(ord.subtotal),
          discountAmount: new Prisma.Decimal(ord.discountAmount),
          shippingFee: new Prisma.Decimal(ord.shippingFee),
          totalAmount: new Prisma.Decimal(ord.totalAmount),
          orderStatus: ord.orderStatus,
          paymentStatus: ord.paymentStatus,
          paymentMethod: ord.paymentMethod,
          customerNotes: ord.customerNotes ?? null,
          items: { create: resolvedItems },
        },
      });
    }
  }

  console.log(
    seedDemoData
      ? 'Seed completed cleanly (with starter catalog, demo coupons & sample orders).'
      : 'Production seed completed cleanly (categories, collections, brands, starter products, delivery zones, pickup location, store settings).'
  );
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
