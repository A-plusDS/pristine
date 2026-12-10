import { Prisma } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';
import { mapPrismaOrder, revalidateStorefrontCache } from '@/lib/catalog-service';
import { sendOrderAlerts } from '@/lib/email';
import { verifyPaystackSignature } from '@/lib/paystack';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get('x-paystack-signature');

  if (!verifyPaystackSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  try {
    const event = JSON.parse(rawBody) as {
      event?: string;
      data?: {
        reference?: string;
        amount?: number;
        status?: string;
      };
    };

    if (event.event !== 'charge.success' || !event.data?.reference) {
      return NextResponse.json({ received: true });
    }

    const reference = event.data.reference;

    const settledOrder = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { transactionReference: reference },
        include: {
          order: { include: { items: true } },
        },
      });

      if (!payment) {
        return null;
      }

      // Idempotency guard: already finalized
      if (payment.status === 'COMPLETED') {
        return null;
      }

      const expectedKobo = Math.round(payment.amount.toNumber() * 100);
      if (typeof event.data?.amount === 'number' && event.data.amount < expectedKobo) {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: 'FAILED',
            gatewayResponse: event.data as Prisma.InputJsonValue,
          },
        });
        return null;
      }

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: 'COMPLETED',
          paidAt: new Date(),
          gatewayResponse: event.data as Prisma.InputJsonValue,
        },
      });

      // If hold had already expired & cancelled, deduct stock cleanly now
      const orderWasCancelled = payment.order.orderStatus === 'CANCELLED';
      if (orderWasCancelled) {
        for (const item of payment.order.items) {
          const updatedVariant = await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stockQuantity: { decrement: item.quantity } },
          });
          await tx.inventoryLog.create({
            data: {
              variantId: item.variantId,
              changeType: 'ORDER_PURCHASE',
              quantityChanged: -item.quantity,
              balanceAfter: updatedVariant.stockQuantity,
              referenceOrderId: payment.orderId,
            },
          });
        }
      } else {
        // Record settled purchase log (stock was already held via RESERVATION_HOLD)
        for (const item of payment.order.items) {
          const v = await tx.productVariant.findUnique({ where: { id: item.variantId } });
          await tx.inventoryLog.create({
            data: {
              variantId: item.variantId,
              changeType: 'ORDER_PURCHASE',
              quantityChanged: 0,
              balanceAfter: v?.stockQuantity ?? 0,
              referenceOrderId: payment.orderId,
            },
          });
        }
      }

      if (payment.order.couponId) {
        await tx.coupon.update({
          where: { id: payment.order.couponId },
          data: { usesCount: { increment: 1 } },
        });
      }

      const updatedOrder = await tx.order.update({
        where: { id: payment.orderId },
        data: {
          orderStatus: 'CONFIRMED',
          paymentStatus: 'COMPLETED',
          holdExpiresAt: null,
        },
        include: { items: true },
      });

      return mapPrismaOrder(updatedOrder);
    });

    if (settledOrder) {
      revalidateStorefrontCache();
      sendOrderAlerts(settledOrder).catch((err) =>
        console.error('[Webhook Email] Failed:', err)
      );
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('[Paystack Webhook] Error:', err);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
