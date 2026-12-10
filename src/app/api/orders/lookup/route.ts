import { NextRequest, NextResponse } from 'next/server';
import { mapPrismaOrder } from '@/lib/catalog-service';
import { formatWhatsAppPhoneDigits, normalizePhoneDigits } from '@/lib/pricing';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`order-lookup:${ip}`, { limit: 20, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many lookup requests. Please wait a minute.' },
      { status: 429 }
    );
  }

  const orderNumber = request.nextUrl.searchParams.get('orderNumber')?.trim().toUpperCase();
  const phone = request.nextUrl.searchParams.get('phone')?.trim();

  if (!orderNumber) {
    return NextResponse.json({ error: 'Order reference is required.' }, { status: 400 });
  }

  if (phone) {
    const perOrderRl = checkRateLimit(`order-lookup:${orderNumber}:${ip}`, {
      limit: 8,
      windowMs: 5 * 60_000,
    });
    if (!perOrderRl.allowed) {
      return NextResponse.json(
        { error: 'Too many phone verification attempts for this order. Please try again later.' },
        { status: 429 }
      );
    }
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Order lookup requires live database.' }, { status: 503 });
  }

  try {
    const dbOrder = await prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true },
    });

    if (!dbOrder) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    const recentOrdersCookie = request.cookies.get('pristine_recent_orders')?.value || '';
    const hasSessionReceipt = recentOrdersCookie
      .split(',')
      .map((s) => s.trim())
      .includes(dbOrder.orderNumber);

    const canonicalReq = formatWhatsAppPhoneDigits(phone || '');
    const canonicalOrder = formatWhatsAppPhoneDigits(dbOrder.customerPhone);
    const reqDigits = normalizePhoneDigits(phone || '');
    const orderDigits = normalizePhoneDigits(dbOrder.customerPhone);
    const phoneMatches =
      canonicalReq.length >= 10 &&
      canonicalOrder.length >= 10 &&
      (canonicalReq === canonicalOrder ||
        (reqDigits.length >= 10 && orderDigits.length >= 10 && reqDigits === orderDigits));

    if (!hasSessionReceipt && !phoneMatches) {
      return NextResponse.json(
        {
          error: 'Please verify the phone number used to place this order.',
          requiresPhoneVerification: true,
        },
        { status: 403 }
      );
    }

    return NextResponse.json({ ok: true, order: mapPrismaOrder(dbOrder) });
  } catch (err) {
    console.error('[Order Lookup] Error:', err);
    return NextResponse.json({ error: 'Failed to look up order.' }, { status: 500 });
  }
}
