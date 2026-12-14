import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { INITIAL_BRANDS, INITIAL_PRODUCTS } from '@/data/catalog';
import { optimizeCloudinaryUrl } from '@/components/StoreImage';
import { DEFAULT_STOREFRONT_CONTENT, getStudioBoardSlot, resolveStorefrontContent, storefrontContentSchema } from '@/lib/storefront-content';
import { MAX_VIDEO_UPLOAD_BYTES, validateUploadFile, validateVideoUploadFile } from '@/lib/cloudinary';
import { isSafeMediaUrl } from '@/lib/upload-validation';
import { verifyPaystackSignature } from '@/lib/paystack';
import {
  formatOrderStatusLabel,
  getAllowedOrderStatuses,
  isUnpaidOnlineCheckout,
  isValidStatusForFulfillment,
} from '@/lib/order-statuses';
import {
  buildBuyerPackingSlipWhatsAppUrl,
  buildWhatsAppEnquiryUrl,
  buildWhatsAppOrderMessage,
  calculatePromoDiscount,
  calculateServerOrderTotals,
  detectDeliveryZoneFromLocation,
  formatWhatsAppPhoneDigits,
} from '@/lib/pricing';
import {
  normalizeBrandName,
  serializePublicProduct,
  slugifyBrandName,
} from '@/types/commerce';

describe('Price visibility redaction security', () => {
  it('strips basePrice and salePrice completely when isPriceVisible is false', () => {
    const hiddenProduct = {
      ...INITIAL_PRODUCTS.find((p) => !p.isPriceVisible)!,
      variants: INITIAL_PRODUCTS.find((p) => !p.isPriceVisible)!.variants.map((v, idx) =>
        idx === 0 ? { ...v, priceOverride: 999_500 } : v
      ),
    };
    expect(hiddenProduct).toBeDefined();

    const serialized = serializePublicProduct(hiddenProduct, INITIAL_BRANDS);
    expect(serialized.priceState).toEqual({ mode: 'PRICE_ON_REQUEST' });
    expect('basePrice' in serialized).toBe(false);
    expect('salePrice' in serialized).toBe(false);
    expect(serialized.variants[0]?.priceOverride).toBeUndefined();
    expect(JSON.stringify(serialized)).not.toContain(String(hiddenProduct.basePrice));
    expect(JSON.stringify(serialized)).not.toContain('999500');
  });

  it('exposes effectivePrice using salePrice when present on visible products', () => {
    const saleProduct = INITIAL_PRODUCTS.find((p) => p.isPriceVisible && p.salePrice)!;
    const serialized = serializePublicProduct(saleProduct, INITIAL_BRANDS);

    expect(serialized.priceState.mode).toBe('VISIBLE');
    if (serialized.priceState.mode === 'VISIBLE') {
      expect(serialized.priceState.effectivePrice).toBe(saleProduct.salePrice);
      expect(serialized.priceState.basePrice).toBe(saleProduct.basePrice);
    }
  });
});

describe('Dynamic brand normalization', () => {
  it('normalizes casing and collapsed whitespace to prevent duplicates', () => {
    expect(normalizeBrandName('  Chrome   Hearts ')).toBe('chrome hearts');
    expect(normalizeBrandName('CHROME HEARTS')).toBe('chrome hearts');
    expect(slugifyBrandName('Hermès Paris')).toBe('hermes-paris');
  });
});

describe('Server-side promo and order total calculations', () => {
  it('calculates percentage discount and shipping fee accurately across approved delivery zones', () => {
    const totals = calculateServerOrderTotals({
      items: [
        { unitPrice: 48000, quantity: 1 },
        { unitPrice: 28500, quantity: 1 },
      ],
      fulfillmentType: 'HOME_DELIVERY',
      deliveryZone: 'within-lekki',
      promo: {
        discountType: 'PERCENTAGE',
        value: 10,
        minOrderValue: 30000,
        isActive: true,
        usesCount: 0,
        maxUses: 100,
      },
    });

    expect(totals.subtotal).toBe(76500);
    expect(totals.discountAmount).toBe(7650);
    expect(totals.shippingFee).toBe(3500);
    expect(totals.totalAmount).toBe(72350);

    const outskirtsTotals = calculateServerOrderTotals({
      items: [{ unitPrice: 20000, quantity: 1 }],
      fulfillmentType: 'HOME_DELIVERY',
      deliveryZone: 'outskirts-of-mainland',
      promo: null,
    });
    expect(outskirtsTotals.shippingFee).toBe(8000);
    expect(outskirtsTotals.totalAmount).toBe(28000);
  });

  it('detects Sangotedo & Epe at ₦8,000, Ajah at ₦4,500, and respects admin-edited areas', () => {
    const sangotedo = detectDeliveryZoneFromLocation({
      street: '14 Monastery Road, Sangotedo, Lekki',
      city: 'Lagos',
      state: 'Lagos',
    });
    expect(sangotedo?.slug).toBe('sangotedo-epe');
    expect(sangotedo?.sampleFee).toBe(8000);

    const epe = detectDeliveryZoneFromLocation({
      street: 'Epe Town',
      city: 'Epe',
      state: 'Lagos',
    });
    expect(epe?.slug).toBe('sangotedo-epe');
    expect(epe?.sampleFee).toBe(8000);

    const ajah = detectDeliveryZoneFromLocation({
      street: 'Addo Road, Ajah',
      city: 'Lagos',
      state: 'Lagos',
    });
    expect(ajah?.slug).toBe('outskirts-of-lekki');
    expect(ajah?.sampleFee).toBe(4500);

    const lekkiPhase1 = detectDeliveryZoneFromLocation({
      street: 'Admiralty Way, Lekki Phase 1',
      city: 'Lagos',
      state: 'Lagos',
    });
    expect(lekkiPhase1?.slug).toBe('within-lekki');
    expect(lekkiPhase1?.sampleFee).toBe(3500);

    const customZones = [
      {
        id: 'custom-1',
        slug: 'custom-vip',
        name: 'Banana Express',
        areasCovered: 'Banana Island',
        label: 'Banana Express',
        etaNote: 'Same day',
        sampleFee: 9500,
        isActive: true,
      },
    ];
    const custom = detectDeliveryZoneFromLocation(
      { street: 'Banana Island Estate', city: 'Lagos', state: 'Lagos' },
      customZones
    );
    expect(custom?.sampleFee).toBe(9500);

    const abuja = detectDeliveryZoneFromLocation({
      street: 'Wuse 2',
      city: 'Abuja',
      state: 'FCT',
    });
    expect(abuja?.slug).toBe('other-states');
    expect(abuja?.sampleFee).toBe(6000);
  });

  it('applies free shipping promo and store pickup zero fee', () => {
    const freeShip = calculatePromoDiscount(50000, {
      discountType: 'FREE_SHIPPING',
      value: 0,
      minOrderValue: 40000,
      isActive: true,
      usesCount: 0,
      maxUses: 10,
    });
    expect(freeShip.freeShipping).toBe(true);
    expect(freeShip.discountAmount).toBe(0);

    const pickupTotals = calculateServerOrderTotals({
      items: [{ unitPrice: 20000, quantity: 1 }],
      fulfillmentType: 'STORE_PICKUP',
      promo: null,
    });
    expect(pickupTotals.shippingFee).toBe(0);
    expect(pickupTotals.totalAmount).toBe(20000);
  });
});

describe('Paystack HMAC-SHA512 webhook verification', () => {
  it('accepts valid signatures and rejects tampered payloads', () => {
    const secret = 'sk_test_example_secret';
    const rawBody = JSON.stringify({ event: 'charge.success', data: { reference: 'PRF-202612-1001' } });
    const sig = crypto.createHmac('sha512', secret).update(rawBody).digest('hex');

    expect(verifyPaystackSignature(rawBody, sig, secret)).toBe(true);
    expect(verifyPaystackSignature(`${rawBody} `, sig, secret)).toBe(false);
    expect(verifyPaystackSignature(rawBody, 'invalid-hex', secret)).toBe(false);
    expect(verifyPaystackSignature(rawBody, null, secret)).toBe(false);
  });
});

describe('Cloudinary upload validation & WhatsApp formatter', () => {
  it('blocks SVG script vectors and oversized uploads', () => {
    expect(validateUploadFile({ type: 'image/svg+xml', size: 1024 }).ok).toBe(false);
    expect(validateUploadFile({ type: 'image/jpeg', size: 10 * 1024 * 1024 }).ok).toBe(false);
    expect(validateUploadFile({ type: 'image/webp', size: 512_000 }).ok).toBe(true);
  });

  it('validates product video clips up to 50 MB (MP4, MOV, WebM)', () => {
    expect(validateVideoUploadFile({ type: 'video/mp4', size: 12 * 1024 * 1024, name: 'fit.mp4' }).ok).toBe(true);
    expect(validateVideoUploadFile({ type: 'video/quicktime', size: 18 * 1024 * 1024, name: 'clip.mov' }).ok).toBe(true);
    expect(validateVideoUploadFile({ type: '', size: 1024, name: 'iphone.MOV' }).ok).toBe(true);
    expect(validateVideoUploadFile({ type: 'video/avi', size: 1024, name: 'clip.avi' }).ok).toBe(false);
    expect(validateVideoUploadFile({ type: 'video/mp4', size: MAX_VIDEO_UPLOAD_BYTES + 1, name: 'big.mp4' }).ok).toBe(false);
  });

  it('formats WhatsApp-assisted order summary cleanly', () => {
    const msg = buildWhatsAppOrderMessage({
      id: 'ord-test',
      orderNumber: 'ORD-WA-9001',
      customerName: 'Chike Obi',
      customerPhone: '+2348012345678',
      isGuest: true,
      fulfillmentType: 'STORE_PICKUP',
      pickupLocationName: 'Pristine Fashion Closet — Lekki',
      items: [
        {
          productId: 'prod-01',
          productTitle: 'Terracotta Linen Matching Set',
          brandName: 'Casablanca',
          variantId: 'v-1',
          sku: 'PRF-SET-TER-L',
          size: 'L',
          colorName: 'Terracotta',
          unitPrice: 48000,
          quantity: 1,
          totalPrice: 48000,
          imageUrl: '/images/prod-set-terracotta.jpg',
        },
      ],
      subtotal: 48000,
      discountAmount: 0,
      shippingFee: 0,
      totalAmount: 48000,
      orderStatus: 'PENDING',
      paymentStatus: 'UNPAID',
      paymentMethod: 'WHATSAPP_ASSISTED',
      createdAt: '2026-12-06T12:00:00Z',
    });

    expect(msg).toContain('NEW ORDER: #ORD-WA-9001');
    expect(msg).toContain('[Casablanca] Terracotta Linen Matching Set');
    expect(msg).toContain('Total: ₦48,000');
  });

  it('builds deterministic WhatsApp enquiry URLs across SSR and client', () => {
    const url = buildWhatsAppEnquiryUrl('Atelier Charcoal Structured Two-Piece', 'atelier-charcoal-two-piece-set');
    expect(url).toContain('https://wa.me/');
    expect(url).toContain('pristinefashioncloset.com%2Fproduct%2Fatelier-charcoal-two-piece-set');
  });

  it('normalizes Nigerian phone numbers and builds buyer WhatsApp packing slip URLs', () => {
    expect(formatWhatsAppPhoneDigits('08139308197')).toBe('2348139308197');
    expect(formatWhatsAppPhoneDigits('+234 801 234 5678')).toBe('2348012345678');
    expect(formatWhatsAppPhoneDigits('+23408139308197')).toBe('2348139308197');

    const slipUrl = buildBuyerPackingSlipWhatsAppUrl({
      id: 'ord-slip',
      orderNumber: 'PRF-202612-9553',
      customerName: 'Tester 2',
      customerPhone: '08139308197',
      isGuest: true,
      fulfillmentType: 'HOME_DELIVERY',
      shippingAddress: { street: '1, My House', city: 'Lagos', state: 'Lagos', country: 'Nigeria' },
      items: [
        {
          productId: 'prod-11',
          productTitle: 'Sandstone Tailored Resort Shorts',
          brandName: 'Casablanca',
          variantId: 'v-11-36',
          sku: 'PRF-SHT-SND-36',
          size: '36',
          colorName: 'Charcoal',
          unitPrice: 18500,
          quantity: 1,
          totalPrice: 18500,
          imageUrl: '/images/prod-trousers-charcoal.jpg',
        },
      ],
      subtotal: 18500,
      discountAmount: 0,
      shippingFee: 3500,
      totalAmount: 22000,
      orderStatus: 'PROCESSING',
      paymentStatus: 'COMPLETED',
      paymentMethod: 'PAYSTACK',
      createdAt: '2026-12-08T14:04:39Z',
    });

    expect(slipUrl.startsWith('https://wa.me/2348139308197?text=')).toBe(true);
    expect(decodeURIComponent(slipUrl)).toContain('Order: #PRF-202612-9553');
    expect(decodeURIComponent(slipUrl)).toContain('Total: ₦22,000');
  });
});

describe('Fulfillment-aware order statuses', () => {
  it('separates Home Delivery and Store Pickup status transitions', () => {
    const deliveryStatuses = getAllowedOrderStatuses('HOME_DELIVERY');
    expect(deliveryStatuses).toContain('SHIPPED');
    expect(deliveryStatuses).not.toContain('READY_FOR_PICKUP');
    expect(isValidStatusForFulfillment('HOME_DELIVERY', 'SHIPPED')).toBe(true);
    expect(isValidStatusForFulfillment('HOME_DELIVERY', 'READY_FOR_PICKUP')).toBe(false);

    const pickupStatuses = getAllowedOrderStatuses('STORE_PICKUP');
    expect(pickupStatuses).toContain('READY_FOR_PICKUP');
    expect(pickupStatuses).not.toContain('SHIPPED');
    expect(isValidStatusForFulfillment('STORE_PICKUP', 'READY_FOR_PICKUP')).toBe(true);
    expect(isValidStatusForFulfillment('STORE_PICKUP', 'SHIPPED')).toBe(false);
    expect(formatOrderStatusLabel('DELIVERED', 'STORE_PICKUP')).toBe('PICKED UP');
    expect(formatOrderStatusLabel('DELIVERED', 'HOME_DELIVERY')).toBe('DELIVERED');
  });

  it('flags unpaid Paystack checkouts while keeping paid and WhatsApp orders visible', () => {
    expect(isUnpaidOnlineCheckout({ paymentMethod: 'PAYSTACK', paymentStatus: 'UNPAID' })).toBe(true);
    expect(isUnpaidOnlineCheckout({ paymentMethod: 'PAYSTACK', paymentStatus: 'PENDING' })).toBe(true);
    expect(isUnpaidOnlineCheckout({ paymentMethod: 'PAYSTACK', paymentStatus: 'FAILED' })).toBe(true);
    expect(isUnpaidOnlineCheckout({ paymentMethod: 'PAYSTACK', paymentStatus: 'COMPLETED' })).toBe(false);
    expect(isUnpaidOnlineCheckout({ paymentMethod: 'PAYSTACK', paymentStatus: 'REFUNDED' })).toBe(false);
    expect(isUnpaidOnlineCheckout({ paymentMethod: 'WHATSAPP_ASSISTED', paymentStatus: 'UNPAID' })).toBe(false);
  });
});

describe('Security & performance URL helpers', () => {
  it('blocks unsafe media URLs while permitting local assets and HTTPS', () => {
    expect(isSafeMediaUrl('/images/prod-shirt-cuban.jpg')).toBe(true);
    expect(isSafeMediaUrl('https://res.cloudinary.com/demo/image/upload/v1/shirt.jpg')).toBe(true);
    expect(isSafeMediaUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeMediaUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeMediaUrl('http://insecure.example.com/a.jpg')).toBe(false);
    expect(isSafeMediaUrl('/images/../secret')).toBe(false);
  });

  it('injects Cloudinary f_auto,q_auto transforms safely on delivery URLs', () => {
    expect(
      optimizeCloudinaryUrl('https://res.cloudinary.com/opfm2nfl/image/upload/v123/shirt.jpg')
    ).toBe('https://res.cloudinary.com/opfm2nfl/image/upload/f_auto,q_auto/v123/shirt.jpg');
    expect(optimizeCloudinaryUrl('/images/prod-shirt-cuban.jpg')).toBe(
      '/images/prod-shirt-cuban.jpg'
    );
  });

  it('validates and merges custom Shop the Complete Look & Hero storefront content safely', () => {
    const partial = resolveStorefrontContent({
      shopTheLook: {
        ...DEFAULT_STOREFRONT_CONTENT.shopTheLook,
        imageUrl: 'https://res.cloudinary.com/opfm2nfl/image/upload/v1/look.avif',
      },
    });
    expect(partial.shopTheLook.imageUrl).toBe(
      'https://res.cloudinary.com/opfm2nfl/image/upload/v1/look.avif'
    );
    expect(partial.shopTheLook.layoutMode).toBe('collage');
    expect(partial.hero.headline).toBe(DEFAULT_STOREFRONT_CONTENT.hero.headline);
    expect(getStudioBoardSlot(0, 7).widthPercent).toBeGreaterThan(25);
    expect(getStudioBoardSlot(6, 7).topPercent).toBeGreaterThan(60);

    const invalid = storefrontContentSchema.safeParse({
      ...DEFAULT_STOREFRONT_CONTENT,
      shopTheLook: {
        ...DEFAULT_STOREFRONT_CONTENT.shopTheLook,
        imageUrl: 'javascript:alert(1)',
      },
    });
    expect(invalid.success).toBe(false);
  });
});
