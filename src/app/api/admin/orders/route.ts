import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import { mapPrismaOrder, revalidateStorefrontCache } from '@/lib/catalog-service';
import { sendOrderAlerts } from '@/lib/email';
import { isValidStatusForFulfillment } from '@/lib/order-statuses';
import { prisma } from '@/lib/prisma';
import { FulfillmentType } from '@/types/commerce';

const orderPatchSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(['updateStatus', 'confirmWhatsAppPaid']),
  orderStatus: z
    .enum([
      'PENDING',
      'CONFIRMED',
      'PROCESSING',
      'READY_FOR_PICKUP',
      'SHIPPED',
      'DELIVERED',
      'CANCELLED',
      'REFUNDED',
    ])
    .optional(),
  paymentStatus: z
    .enum(['UNPAID', 'PENDING', 'COMPLETED', 'FAILED', 'REFUNDED'])
    .optional(),
});

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = orderPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid order update payload.' }, { status: 400 });
    }

    const { id, action, orderStatus, paymentStatus } = parsed.data;

    if (action === 'confirmWhatsAppPaid') {
      const { order: updated, justCompleted } = await prisma.$transaction(async (tx) => {
        const order = await tx.order.findUnique({
          where: { id },
          include: { items: true },
        });
        if (!order) throw new Error('NOT_FOUND');

        const wasUnpaid = order.paymentStatus !== 'COMPLETED';
        if (wasUnpaid) {
          const existingHold = await tx.inventoryLog.findFirst({
            where: { referenceOrderId: order.id, changeType: 'RESERVATION_HOLD' },
          });

          if (!existingHold) {
            for (const item of order.items) {
              const variant = await tx.productVariant.findUnique({ where: { id: item.variantId } });
              if (!variant) continue;
              const nextStock = Math.max(0, variant.stockQuantity - item.quantity);
              await tx.productVariant.update({
                where: { id: item.variantId },
                data: { stockQuantity: nextStock },
              });
              await tx.inventoryLog.create({
                data: {
                  variantId: item.variantId,
                  changeType: 'ORDER_PURCHASE',
                  quantityChanged: -item.quantity,
                  balanceAfter: nextStock,
                  referenceOrderId: order.id,
                  createdBy: auth.session.userId,
                },
              });
            }
          }

          await tx.payment.create({
            data: {
              orderId: order.id,
              transactionReference: `${order.orderNumber}-STAFF-${Date.now()}`,
              gateway: order.paymentMethod,
              amount: order.totalAmount,
              currency: 'NGN',
              status: 'COMPLETED',
              paidAt: new Date(),
            },
          });
        }

        const finalized = await tx.order.update({
          where: { id },
          data: {
            orderStatus: 'CONFIRMED',
            paymentStatus: 'COMPLETED',
            holdExpiresAt: null,
          },
          include: { items: true },
        });

        return { order: finalized, justCompleted: wasUnpaid };
      });

      const mapped = mapPrismaOrder(updated);
      revalidateStorefrontCache();
      if (justCompleted) {
        try {
          await sendOrderAlerts(mapped);
        } catch (emailErr) {
          console.error('[Admin Orders Email] Failed:', {
            orderNumber: mapped.orderNumber,
            error: emailErr instanceof Error ? emailErr.message : String(emailErr),
          });
        }
      }
      return NextResponse.json({ ok: true, order: mapped });
    }

    if (action === 'updateStatus' && orderStatus) {
      const existing = await prisma.order.findUnique({
        where: { id },
        select: { id: true, fulfillmentType: true },
      });
      if (!existing) {
        return NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 });
      }
      if (!isValidStatusForFulfillment(existing.fulfillmentType as FulfillmentType, orderStatus)) {
        return NextResponse.json(
          {
            ok: false,
            error:
              existing.fulfillmentType === 'STORE_PICKUP'
                ? 'Store pickup orders cannot be marked as Shipped.'
                : 'Home delivery orders cannot be marked as Ready for Pickup.',
          },
          { status: 400 }
        );
      }

      const updated = await prisma.order.update({
        where: { id },
        data: {
          orderStatus,
          ...(paymentStatus ? { paymentStatus } : {}),
        },
        include: { items: true },
      });
      return NextResponse.json({ ok: true, order: mapPrismaOrder(updated) });
    }

    return NextResponse.json({ ok: false, error: 'Invalid order update.' }, { status: 400 });
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') {
      return NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 });
    }
    console.error('[Admin Orders PATCH] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to update order.' }, { status: 500 });
  }
}
