import { Prisma } from '@prisma/client';
import { mapPrismaOrder } from '@/lib/catalog-service';
import { prisma } from '@/lib/prisma';
import { Order } from '@/types/commerce';

export interface SettlePaystackPaymentParams {
  reference: string;
  amountKobo?: number;
  gatewayResponse: unknown;
  markUnderpaidAsFailed?: boolean;
}

export interface SettlePaystackPaymentResult {
  order: Order | null;
  justSettled: boolean;
  underpaid?: boolean;
}

/**
 * Atomically settles a Paystack payment and returns `justSettled: true` only on
 * the first transition to `COMPLETED` so duplicate callbacks never re-send emails.
 */
export async function settlePaystackPayment(
  params: SettlePaystackPaymentParams
): Promise<SettlePaystackPaymentResult> {
  return prisma.$transaction(
    async (tx) => {
      // Lock the payment row so concurrent webhook & browser redirect settle cleanly once.
      await tx.$queryRaw`
        SELECT id FROM payments
        WHERE transaction_reference = ${params.reference}
        FOR UPDATE
      `;

      const payment = await tx.payment.findUnique({
        where: { transactionReference: params.reference },
        include: { order: { include: { items: true } } },
      });

      if (!payment) {
        return { order: null, justSettled: false };
      }

      if (payment.status === 'COMPLETED') {
        return { order: mapPrismaOrder(payment.order), justSettled: false };
      }

      const expectedKobo = Math.round(payment.amount.toNumber() * 100);
      if (typeof params.amountKobo === 'number' && params.amountKobo < expectedKobo) {
        if (params.markUnderpaidAsFailed) {
          await tx.payment.update({
            where: { id: payment.id },
            data: {
              status: 'FAILED',
              gatewayResponse: params.gatewayResponse as Prisma.InputJsonValue,
            },
          });
        }
        return { order: null, justSettled: false, underpaid: true };
      }

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: 'COMPLETED',
          paidAt: new Date(),
          gatewayResponse: params.gatewayResponse as Prisma.InputJsonValue,
        },
      });

      // If hold had already expired & cancelled, deduct stock cleanly now.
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
        // Record settled purchase log (stock was already held via RESERVATION_HOLD).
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

      return { order: mapPrismaOrder(updatedOrder), justSettled: true };
    },
    { maxWait: 10_000, timeout: 25_000 }
  );
}
