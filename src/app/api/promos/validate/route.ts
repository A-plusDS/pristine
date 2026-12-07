import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { INITIAL_PROMO_CODES } from '@/data/catalog';
import { calculatePromoDiscount, formatNaira } from '@/lib/pricing';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const schema = z.object({
  code: z.string().trim().min(1).max(50),
  subtotal: z.number().nonnegative(),
});

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`promo:${ip}`, { limit: 25, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, message: 'Too many requests. Please try again shortly.' },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, message: 'Invalid promo code request.' }, { status: 400 });
    }

    const cleanCode = parsed.data.code.toUpperCase();
    const subtotal = parsed.data.subtotal;

    const promo = isDatabaseConfigured()
      ? await prisma.coupon.findUnique({ where: { code: cleanCode } }).then((c) =>
          c
            ? {
                code: c.code,
                discountType: c.discountType,
                value: c.value.toNumber(),
                minOrderValue: c.minOrderValue.toNumber(),
                usesCount: c.usesCount,
                maxUses: c.maxUses ?? 0,
                isActive: c.isActive,
                description: c.description,
                startDate: c.startDate,
                endDate: c.endDate,
              }
            : null
        )
      : (() => {
          const match = INITIAL_PROMO_CODES.find((p) => p.code.toUpperCase() === cleanCode);
          return match ? { ...match, startDate: null, endDate: null } : null;
        })();

    if (!promo || !promo.isActive) {
      return NextResponse.json(
        { ok: false, message: 'Invalid or inactive discount code.' },
        { status: 404 }
      );
    }

    const now = new Date();
    if (promo.startDate && promo.startDate > now) {
      return NextResponse.json({ ok: false, message: 'This discount code is not active yet.' }, { status: 400 });
    }
    if (promo.endDate && promo.endDate < now) {
      return NextResponse.json({ ok: false, message: 'This discount code has expired.' }, { status: 400 });
    }
    if (promo.maxUses > 0 && promo.usesCount >= promo.maxUses) {
      return NextResponse.json(
        { ok: false, message: 'This discount code has reached its maximum redemptions.' },
        { status: 400 }
      );
    }
    if (subtotal < promo.minOrderValue) {
      return NextResponse.json(
        {
          ok: false,
          message: `Minimum order of ${formatNaira(promo.minOrderValue)} required for ${promo.code}.`,
        },
        { status: 400 }
      );
    }

    const result = calculatePromoDiscount(subtotal, promo);
    return NextResponse.json({
      ok: true,
      code: promo.code,
      discountType: promo.discountType,
      discountAmount: result.discountAmount,
      freeShipping: result.freeShipping,
      message: `${promo.code} applied: ${promo.description}`,
    });
  } catch (err) {
    console.error('[Promo Validate] Error:', err);
    return NextResponse.json({ ok: false, message: 'Could not validate promo code.' }, { status: 500 });
  }
}
