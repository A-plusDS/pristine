import { NextRequest, NextResponse } from 'next/server';
import { revalidateStorefrontCache } from '@/lib/catalog-service';
import { sendOrderAlerts } from '@/lib/email';
import { verifyPaystackSignature } from '@/lib/paystack';
import { settlePaystackPayment } from '@/lib/paystack-settlement';
import { isDatabaseConfigured } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get('x-paystack-signature');

  if (!verifyPaystackSignature(rawBody, signature)) {
    console.warn('[Paystack Webhook] Invalid webhook signature received');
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
    const { order: settledOrder, justSettled } = await settlePaystackPayment({
      reference,
      amountKobo: typeof event.data.amount === 'number' ? event.data.amount : undefined,
      gatewayResponse: event.data,
      markUnderpaidAsFailed: true,
    });

    if (settledOrder && justSettled) {
      revalidateStorefrontCache();
      try {
        await sendOrderAlerts(settledOrder);
      } catch (err) {
        console.error('[Webhook Email] Failed:', {
          orderNumber: settledOrder.orderNumber,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('[Paystack Webhook] Error:', err);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
