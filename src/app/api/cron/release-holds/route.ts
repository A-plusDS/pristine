import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

async function handleReleaseHolds(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get('authorization');

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true, released: 0, mode: 'seed-fallback' });
  }

  const now = new Date();
  const expiredOrders = await prisma.order.findMany({
    where: {
      orderStatus: 'PENDING',
      paymentStatus: 'UNPAID',
      paymentMethod: { in: ['PAYSTACK', 'FLUTTERWAVE'] },
      holdExpiresAt: { lt: now },
    },
    include: { items: true },
  });

  let releasedCount = 0;

  for (const order of expiredOrders) {
    await prisma.$transaction(async (tx) => {
      const fresh = await tx.order.findUnique({ where: { id: order.id } });
      if (!fresh || fresh.orderStatus !== 'PENDING' || fresh.paymentStatus !== 'UNPAID') {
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

  return NextResponse.json({ ok: true, released: releasedCount });
}

export async function POST(request: NextRequest) {
  return handleReleaseHolds(request);
}

export async function GET(request: NextRequest) {
  return handleReleaseHolds(request);
}
