import { NextRequest, NextResponse } from 'next/server';
import { mapPrismaOrder, revalidateStorefrontCache } from '@/lib/catalog-service';
import { sendOrderAlerts } from '@/lib/email';
import { isPaystackConfigured, verifyPaystackTransaction } from '@/lib/paystack';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function GET(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`paystack-verify:${ip}`, { limit: 30, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many verification attempts.' }, { status: 429 });
  }
  const reference = request.nextUrl.searchParams.get('reference')?.trim();
  if (!reference) {
    return NextResponse.json({ error: 'Transaction reference is required' }, { status: 400 });
  }

  if (!isDatabaseConfigured() || !isPaystackConfigured()) {
    return NextResponse.json({ error: 'Paystack verification not configured' }, { status: 503 });
  }

  try {
    const verification = await verifyPaystackTransaction(reference);
    if (!verification.verified) {
      return NextResponse.json({ ok: false, status: verification.status });
    }

    const settledOrder = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { transactionReference: reference },
        include: { order: { include: { items: true } } },
      });

      if (!payment) return null;
      if (payment.status === 'COMPLETED') {
        return mapPrismaOrder(payment.order);
      }

      if (verification.amountNaira < Math.round(payment.amount.toNumber())) {
        return null;
      }

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: 'COMPLETED',
          paidAt: new Date(),
          gatewayResponse: verification.raw as object,
        },
      });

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
      sendOrderAlerts(settledOrder).catch(() => {});
    }

    return NextResponse.json({ ok: Boolean(settledOrder), order: settledOrder });
  } catch (err) {
    console.error('[Paystack Verify] Error:', err);
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 });
  }
}
