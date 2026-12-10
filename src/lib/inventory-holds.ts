import { prisma } from '@/lib/prisma';

/**
 * Releases expired 15-minute online-checkout stock holds and marks abandoned orders CANCELLED.
 * Safe and idempotent across concurrent cron/request calls via row re-checks inside transactions.
 */
export async function releaseExpiredInventoryHolds(): Promise<number> {
  const now = new Date();
  const expiredOrders = await prisma.order.findMany({
    where: {
      orderStatus: 'PENDING',
      paymentStatus: { in: ['UNPAID', 'PENDING'] },
      paymentMethod: { in: ['PAYSTACK', 'FLUTTERWAVE'] },
      holdExpiresAt: { lt: now },
    },
    include: { items: true },
  });

  let releasedCount = 0;

  for (const order of expiredOrders) {
    await prisma.$transaction(async (tx) => {
      const fresh = await tx.order.findUnique({ where: { id: order.id } });
      if (
        !fresh ||
        fresh.orderStatus !== 'PENDING' ||
        (fresh.paymentStatus !== 'UNPAID' && fresh.paymentStatus !== 'PENDING')
      ) {
        return;
      }

      for (const item of order.items) {
        const updatedVariant = await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stockQuantity: { increment: item.quantity } },
        });
        await tx.inventoryLog.create({
          data: {
            variantId: item.variantId,
            changeType: 'HOLD_RELEASE',
            quantityChanged: item.quantity,
            balanceAfter: updatedVariant.stockQuantity,
            referenceOrderId: order.id,
          },
        });
      }

      await tx.order.update({
        where: { id: order.id },
        data: {
          orderStatus: 'CANCELLED',
          paymentStatus: 'FAILED',
          holdExpiresAt: null,
        },
      });
      await tx.payment.updateMany({
        where: { orderId: order.id, status: 'PENDING' },
        data: { status: 'FAILED' },
      });
      releasedCount += 1;
    });
  }

  return releasedCount;
}
