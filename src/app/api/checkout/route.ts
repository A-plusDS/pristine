import crypto from 'node:crypto';
import { Prisma } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { DELIVERY_ZONES, STORE_PICKUP_LOCATIONS } from '@/data/catalog';
import { mapPrismaDeliveryZone, mapPrismaOrder, revalidateStorefrontCache } from '@/lib/catalog-service';
import { sendOrderAlerts } from '@/lib/email';
import { releaseExpiredInventoryHolds } from '@/lib/inventory-holds';
import { initializePaystackTransaction, isPaystackConfigured } from '@/lib/paystack';
import {
  buildWhatsAppOrderUrl,
  calculateServerOrderTotals,
  detectDeliveryZoneFromLocation,
  normalizePhoneDigits,
} from '@/lib/pricing';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { DeliveryZoneId, Order } from '@/types/commerce';

const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, 'Full name is required').max(150),
  customerPhone: z.string().trim().min(7, 'Valid phone number is required').max(40),
  customerEmail: z
    .string()
    .trim()
    .min(1, 'Email address is required for your receipt and order confirmation.')
    .email('Please enter a valid email address.')
    .max(254),
  fulfillmentType: z.enum(['HOME_DELIVERY', 'STORE_PICKUP']),
  deliveryZone: z.string().trim().max(80).optional(),
  pickupLocationId: z.string().uuid().optional(),
  shippingAddress: z
    .object({
      street: z.string().trim().min(3).max(300),
      city: z.string().trim().min(2).max(100),
      state: z.string().trim().min(2).max(100),
      country: z.string().trim().min(2).max(100).default('Nigeria'),
    })
    .optional(),
  promoCode: z.string().trim().max(50).optional().nullable(),
  // WhatsApp-Assisted payment is temporarily commented out; all checkout payments go through Paystack.
  paymentMethod: z.enum(['PAYSTACK']), // z.enum(['PAYSTACK', 'WHATSAPP_ASSISTED'])
  customerNotes: z.string().trim().max(500).optional(),
  items: z
    .array(
      z.object({
        variantId: z
          .string()
          .uuid('One or more items in your bag are outdated. Please clear your bag and re-add them.'),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1, 'Your shopping bag is empty')
    .max(30),
});

function createOrderNumber(isWhatsApp: boolean): string {
  const rand = crypto.randomInt(1000, 9999);
  if (isWhatsApp) return `ORD-WA-${rand}`;
  const now = new Date();
  const ym = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  return `PRF-${ym}-${rand}`;
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`checkout:${ip}`, { limit: 15, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many checkout attempts. Please wait a moment.' },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid checkout details.' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (input.fulfillmentType === 'HOME_DELIVERY' && !input.shippingAddress) {
      return NextResponse.json(
        { ok: false, error: 'Delivery address is required for Home Delivery.' },
        { status: 400 }
      );
    }

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          code: 'DB_NOT_CONFIGURED',
          error: 'Database is not configured in this environment.',
        },
        { status: 503 }
      );
    }

    const isWhatsApp = false; // (input.paymentMethod as string) === 'WHATSAPP_ASSISTED'
    if (!isWhatsApp && !isPaystackConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          code: 'PAYMENT_NOT_CONFIGURED',
          error:
            'Online payment gateway is not configured yet. Please configure PAYSTACK_SECRET_KEY.',
        },
        { status: 503 }
      );
    }

    await releaseExpiredInventoryHolds().catch(() => 0);

    const variantIds = Array.from(new Set(input.items.map((i) => i.variantId)));
    const holdExpiresAt = !isWhatsApp ? new Date(Date.now() + 15 * 60 * 1000) : null;

    const txResult = await prisma.$transaction(
      async (tx) => {
        // Lock requested variant rows to prevent overselling race conditions
        await tx.$queryRaw`
          SELECT id FROM product_variants
          WHERE id = ANY(${variantIds}::uuid[])
          FOR UPDATE
        `;

      const dbVariants = await tx.productVariant.findMany({
        where: { id: { in: variantIds }, isActive: true },
        include: {
          product: {
            include: {
              brand: { select: { name: true } },
              images: { orderBy: { displayOrder: 'asc' } },
            },
          },
        },
      });

      const variantMap = new Map(dbVariants.map((v) => [v.id, v]));
      const lineItems: {
        variantId: string;
        productId: string;
        productTitle: string;
        brandName: string;
        sku: string;
        variantSize: string;
        variantColor: string;
        imageUrl: string;
        unitPrice: number;
        quantity: number;
        totalPrice: number;
        currentStock: number;
      }[] = [];

      for (const reqItem of input.items) {
        const variant = variantMap.get(reqItem.variantId);
        if (!variant || !variant.product.isPublished) {
          throw new Error('UNAVAILABLE_ITEM');
        }
        // SECURITY RULE: Block hidden-price items from checkout
        if (!variant.product.isPriceVisible) {
          throw new Error(`HIDDEN_PRICE:${variant.product.title}`);
        }
        if (variant.stockQuantity < reqItem.quantity) {
          throw new Error(`INSUFFICIENT_STOCK:${variant.product.title} (${variant.size})`);
        }

        const effectivePrice =
          variant.priceOverride !== null
            ? variant.priceOverride.toNumber()
            : variant.product.salePrice !== null
            ? variant.product.salePrice.toNumber()
            : variant.product.basePrice.toNumber();

        const primaryImage =
          variant.product.images.find((img) => img.isPrimary)?.imageUrl ??
          variant.product.images[0]?.imageUrl ??
          '';

        lineItems.push({
          variantId: variant.id,
          productId: variant.productId,
          productTitle: variant.product.title,
          brandName: variant.product.brand.name,
          sku: variant.sku,
          variantSize: variant.size,
          variantColor: variant.colorName,
          imageUrl: primaryImage,
          unitPrice: effectivePrice,
          quantity: reqItem.quantity,
          totalPrice: effectivePrice * reqItem.quantity,
          currentStock: variant.stockQuantity,
        });
      }

      // Validate promo code server-side
      let couponRecord: {
        id: string;
        code: string;
        discountType: 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING';
        value: number;
        minOrderValue: number;
        usesCount: number;
        maxUses: number;
        isActive: boolean;
      } | null = null;

      if (input.promoCode?.trim()) {
        const c = await tx.coupon.findUnique({
          where: { code: input.promoCode.trim().toUpperCase() },
        });
        const now = new Date();
        if (
          c &&
          c.isActive &&
          (!c.startDate || c.startDate <= now) &&
          (!c.endDate || c.endDate >= now)
        ) {
          couponRecord = {
            id: c.id,
            code: c.code,
            discountType: c.discountType,
            value: c.value.toNumber(),
            minOrderValue: c.minOrderValue.toNumber(),
            usesCount: c.usesCount,
            maxUses: c.maxUses ?? 0,
            isActive: c.isActive,
          };
        }
      }

      const dbZones = await tx.deliveryZone.findMany({
        where: { isActive: true },
        orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
      });
      const liveZones =
        dbZones.length > 0 ? dbZones.map(mapPrismaDeliveryZone) : DELIVERY_ZONES;

      const matchedZone =
        input.fulfillmentType === 'HOME_DELIVERY'
          ? liveZones.find(
              (z) => z.slug === input.deliveryZone || z.id === input.deliveryZone
            ) ??
            (input.shippingAddress
              ? detectDeliveryZoneFromLocation(input.shippingAddress, liveZones)
              : null) ??
            liveZones[0]
          : null;
      const resolvedZoneSlug = matchedZone?.slug ?? matchedZone?.id ?? input.deliveryZone;

      const totals = calculateServerOrderTotals({
        items: lineItems,
        fulfillmentType: input.fulfillmentType,
        deliveryZone: resolvedZoneSlug as DeliveryZoneId | undefined,
        deliveryZones: liveZones,
        promo: couponRecord,
      });

      const pickup =
        input.fulfillmentType === 'STORE_PICKUP'
          ? (input.pickupLocationId
              ? await tx.storePickupLocation.findFirst({
                  where: { id: input.pickupLocationId, isActive: true },
                })
              : null) ??
            (await tx.storePickupLocation.findFirst({ where: { isActive: true } }))
          : null;

      const flagshipFallback = STORE_PICKUP_LOCATIONS[0];
      const pickupLocationName =
        input.fulfillmentType === 'STORE_PICKUP'
          ? pickup
            ? `${pickup.name} — ${pickup.streetAddress}, ${pickup.state}`
            : `${flagshipFallback.name} — ${flagshipFallback.streetAddress}, ${flagshipFallback.state}`
          : null;

      const orderNumber = createOrderNumber(isWhatsApp);

      const normalizedCustomerEmail = input.customerEmail.trim().toLowerCase();

      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          customerEmail: normalizedCustomerEmail,
          isGuest: true,
          fulfillmentType: input.fulfillmentType,
          deliveryZone:
            input.fulfillmentType === 'HOME_DELIVERY'
              ? resolvedZoneSlug ?? 'within-lekki'
              : null,
          shippingAddressJson:
            input.fulfillmentType === 'HOME_DELIVERY' && input.shippingAddress
              ? input.shippingAddress
              : Prisma.JsonNull,
          pickupLocationId: pickup?.id ?? null,
          pickupLocationName,
          couponId: totals.discountAmount > 0 || (couponRecord?.discountType === 'FREE_SHIPPING' && totals.shippingFee === 0) ? couponRecord?.id ?? null : null,
          couponCode: totals.discountAmount > 0 || (couponRecord?.discountType === 'FREE_SHIPPING' && totals.shippingFee === 0) ? couponRecord?.code ?? null : null,
          subtotal: new Prisma.Decimal(totals.subtotal),
          discountAmount: new Prisma.Decimal(totals.discountAmount),
          shippingFee: new Prisma.Decimal(totals.shippingFee),
          totalAmount: new Prisma.Decimal(totals.totalAmount),
          orderStatus: 'PENDING',
          paymentStatus: 'UNPAID',
          paymentMethod: input.paymentMethod,
          holdExpiresAt,
          customerNotes: input.customerNotes || null,
          items: {
            create: lineItems.map((li) => ({
              variantId: li.variantId,
              productId: li.productId,
              productTitle: li.productTitle,
              brandName: li.brandName,
              sku: li.sku,
              variantSize: li.variantSize,
              variantColor: li.variantColor,
              imageUrl: li.imageUrl,
              unitPrice: new Prisma.Decimal(li.unitPrice),
              quantity: li.quantity,
              totalPrice: new Prisma.Decimal(li.totalPrice),
            })),
          },
        },
        include: { items: true },
      });

      // Place 15-minute inventory reservation hold for online Paystack checkout
      if (!isWhatsApp) {
        const inventoryLogs: {
          variantId: string;
          changeType: 'RESERVATION_HOLD';
          quantityChanged: number;
          balanceAfter: number;
          referenceOrderId: string;
        }[] = [];

        for (const li of lineItems) {
          const updatedVariant = await tx.productVariant.update({
            where: { id: li.variantId },
            data: { stockQuantity: { decrement: li.quantity } },
          });
          inventoryLogs.push({
            variantId: li.variantId,
            changeType: 'RESERVATION_HOLD',
            quantityChanged: -li.quantity,
            balanceAfter: updatedVariant.stockQuantity,
            referenceOrderId: createdOrder.id,
          });
        }

        if (inventoryLogs.length > 0) {
          await tx.inventoryLog.createMany({ data: inventoryLogs });
        }

        await tx.payment.create({
          data: {
            orderId: createdOrder.id,
            transactionReference: orderNumber,
            gateway: 'PAYSTACK',
            amount: new Prisma.Decimal(totals.totalAmount),
            currency: 'NGN',
            status: 'PENDING',
          },
        });
      } else if (couponRecord && (totals.discountAmount > 0 || totals.shippingFee === 0)) {
        await tx.coupon.update({
          where: { id: couponRecord.id },
          data: { usesCount: { increment: 1 } },
        });
      }

      return createdOrder;
      },
      { maxWait: 10_000, timeout: 25_000 }
    );

    const mappedOrder: Order = mapPrismaOrder(txResult);

    let authorizationUrl: string | undefined;
    if (!isWhatsApp) {
      const origin =
        request.headers.get('origin')?.trim() ||
        process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
        request.nextUrl.origin;
      const customerReceiptEmail =
        mappedOrder.customerEmail ||
        `${normalizePhoneDigits(input.customerPhone) || 'guest'}@orders.pristinefashioncloset.com`;

      try {
        console.info('[Checkout] Initializing Paystack transaction', {
          orderNumber: mappedOrder.orderNumber,
          amountNaira: mappedOrder.totalAmount,
          customerEmail: customerReceiptEmail,
        });
        const paystackInit = await initializePaystackTransaction({
          email: customerReceiptEmail,
          amountNaira: mappedOrder.totalAmount,
          reference: mappedOrder.orderNumber,
          callbackUrl: `${origin}/order-confirmation/${mappedOrder.orderNumber}?gateway=paystack`,
          metadata: {
            orderId: mappedOrder.id,
            orderNumber: mappedOrder.orderNumber,
            customerName: mappedOrder.customerName,
            customerPhone: mappedOrder.customerPhone,
            customerEmail: customerReceiptEmail,
          },
        });
        authorizationUrl = paystackInit.authorizationUrl;
      } catch (paystackErr) {
        // Release inventory hold cleanly if Paystack initialization failed
        await prisma.$transaction(async (tx) => {
          for (const item of mappedOrder.items) {
            const restored = await tx.productVariant.update({
              where: { id: item.variantId },
              data: { stockQuantity: { increment: item.quantity } },
            });
            await tx.inventoryLog.create({
              data: {
                variantId: item.variantId,
                changeType: 'HOLD_RELEASE',
                quantityChanged: item.quantity,
                balanceAfter: restored.stockQuantity,
                referenceOrderId: mappedOrder.id,
              },
            });
          }
          await tx.order.update({
            where: { id: mappedOrder.id },
            data: { orderStatus: 'CANCELLED', paymentStatus: 'FAILED', holdExpiresAt: null },
          });
        }).catch((cleanupErr) => console.error('[Checkout] Hold release cleanup failed:', cleanupErr));

        const paystackMsg =
          paystackErr instanceof Error ? paystackErr.message : 'Paystack initialization failed.';
        console.error('[Checkout Paystack Init Error]:', paystackMsg);
        return NextResponse.json(
          { ok: false, error: `Payment initialization error: ${paystackMsg}` },
          { status: 502 }
        );
      }
    } else {
      // Fire-and-forget WhatsApp order alert email to staff
      sendOrderAlerts(mappedOrder).catch((err) =>
        console.error('[Email] Failed sending WhatsApp order alert:', err)
      );
    }

    const response = NextResponse.json({
      ok: true,
      order: mappedOrder,
      authorizationUrl,
      whatsappUrl: isWhatsApp ? buildWhatsAppOrderUrl(mappedOrder) : undefined,
    });
    revalidateStorefrontCache();

    // Store signed recent order reference in HttpOnly cookie so confirmation page can verify ownership
    const existingCookie = request.cookies.get('pristine_recent_orders')?.value || '';
    const recentSet = new Set(
      existingCookie
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    );
    recentSet.add(mappedOrder.orderNumber);
    const updatedCookie = Array.from(recentSet).slice(-10).join(',');

    response.cookies.set('pristine_recent_orders', updatedCookie, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Checkout failed.';
    if (message.startsWith('HIDDEN_PRICE:')) {
      return NextResponse.json(
        {
          ok: false,
          error: `${message.replace('HIDDEN_PRICE:', '')} is Price on Request and cannot be purchased online.`,
        },
        { status: 400 }
      );
    }
    if (message.startsWith('INSUFFICIENT_STOCK:')) {
      return NextResponse.json(
        {
          ok: false,
          error: `Insufficient stock for ${message.replace('INSUFFICIENT_STOCK:', '')}.`,
        },
        { status: 409 }
      );
    }
    if (message === 'UNAVAILABLE_ITEM') {
      return NextResponse.json(
        { ok: false, error: 'One or more items in your bag are no longer available.' },
        { status: 400 }
      );
    }

    console.error('[Checkout] Error:', err);
    return NextResponse.json({ ok: false, error: 'Could not complete checkout.' }, { status: 500 });
  }
}
