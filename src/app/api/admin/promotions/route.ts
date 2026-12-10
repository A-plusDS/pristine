import { Prisma } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import { revalidateStorefrontCache } from '@/lib/catalog-service';
import { prisma } from '@/lib/prisma';
import { isSafeMediaUrl } from '@/lib/upload-validation';

const bannerSchema = z.object({
  eyebrow: z.string().trim().min(1).max(160),
  headline: z.string().trim().min(1).max(255),
  subtext: z.string().trim().min(1).max(1000),
  ctaLabel: z.string().trim().min(1).max(120),
  ctaHref: z
    .string()
    .trim()
    .min(1)
    .max(255)
    .refine((u) => u.startsWith('/') || isSafeMediaUrl(u), 'Banner link must be a valid route or HTTPS URL.'),
  imageUrl: z
    .string()
    .trim()
    .min(1)
    .max(2000)
    .refine(isSafeMediaUrl, 'Banner image URL must use HTTPS or /images/.'),
  isActive: z.boolean(),
});

const createPromoSchema = z.object({
  code: z.string().trim().min(2).max(50),
  discountType: z.enum(['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING']),
  value: z.number().nonnegative(),
  minOrderValue: z.number().nonnegative().default(0),
  maxUses: z.number().int().positive().default(100),
  description: z.string().trim().max(255).default(''),
});

const togglePromoSchema = z.object({
  id: z.string().uuid(),
});

export async function PUT(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = bannerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid banner payload.' }, { status: 400 });
    }

    const existing = await prisma.promoBanner.findFirst();
    const banner = existing
      ? await prisma.promoBanner.update({ where: { id: existing.id }, data: parsed.data })
      : await prisma.promoBanner.create({ data: parsed.data });

    revalidateStorefrontCache();
    return NextResponse.json({ ok: true, banner });
  } catch (err) {
    console.error('[Admin Banner PUT] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to save banner.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = createPromoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid promo code details.' }, { status: 400 });
    }

    const code = parsed.data.code.toUpperCase();
    const existing = await prisma.coupon.findUnique({ where: { code } });
    if (existing) {
      return NextResponse.json(
        { ok: false, error: `Promo code "${code}" already exists.` },
        { status: 409 }
      );
    }

    const created = await prisma.coupon.create({
      data: {
        code,
        discountType: parsed.data.discountType,
        value: new Prisma.Decimal(parsed.data.value),
        minOrderValue: new Prisma.Decimal(parsed.data.minOrderValue),
        maxUses: parsed.data.maxUses,
        description: parsed.data.description,
        isActive: true,
      },
    });

    return NextResponse.json({
      ok: true,
      promo: {
        id: created.id,
        code: created.code,
        discountType: created.discountType,
        value: created.value.toNumber(),
        minOrderValue: created.minOrderValue.toNumber(),
        usesCount: created.usesCount,
        maxUses: created.maxUses ?? 0,
        isActive: created.isActive,
        description: created.description,
      },
    });
  } catch (err) {
    console.error('[Admin Promo POST] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to create promo code.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = togglePromoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid promo toggle payload.' }, { status: 400 });
    }

    const promo = await prisma.coupon.findUnique({ where: { id: parsed.data.id } });
    if (!promo) {
      return NextResponse.json({ ok: false, error: 'Promo code not found.' }, { status: 404 });
    }

    const updated = await prisma.coupon.update({
      where: { id: promo.id },
      data: { isActive: !promo.isActive },
    });

    return NextResponse.json({ ok: true, isActive: updated.isActive });
  } catch (err) {
    console.error('[Admin Promo PATCH] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to update promo code.' }, { status: 500 });
  }
}
