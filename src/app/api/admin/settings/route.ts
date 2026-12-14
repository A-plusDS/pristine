import { Prisma } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import { DEFAULT_STORE_SETTINGS, mapPrismaDeliveryZone, revalidateStorefrontCache } from '@/lib/catalog-service';
import { prisma } from '@/lib/prisma';
import { storefrontContentSchema } from '@/lib/storefront-content';
import { slugifyBrandName } from '@/types/commerce';

const storeSettingsSchema = z.object({
  whatsappNumberRaw: z.string().trim().min(6).max(40),
  whatsappDisplay: z.string().trim().min(6).max(60),
  supportEmail: z.string().trim().email().max(255),
  instagramHandle: z.string().trim().min(2).max(100),
  instagramUrl: z.string().trim().min(5).max(1000),
  storeAddress: z.string().trim().min(5).max(400),
  deliveryEstimateLagos: z.string().trim().min(3).max(200),
  deliveryEstimateNationwide: z.string().trim().min(3).max(200),
  deliverySummaryShort: z.string().trim().min(3).max(255),
  deliveryConditionsNote: z.string().trim().max(500).default(''),
  tickerText: z.string().trim().min(3).max(255),
});

const createZoneSchema = z.object({
  resource: z.literal('zone'),
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(80).optional(),
  areasCovered: z.string().trim().max(500).default(''),
  fee: z.number().nonnegative(),
  etaNote: z.string().trim().min(2).max(160).default('Estimated 24–48 hours'),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

const createPickupSchema = z.object({
  resource: z.literal('pickup'),
  name: z.string().trim().min(2).max(150),
  streetAddress: z.string().trim().min(3).max(300),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  phoneContact: z.string().trim().min(5).max(50),
  operatingHours: z.string().trim().min(2).max(255),
  pickupInstructions: z.string().trim().max(500).default(''),
  isActive: z.boolean().default(true),
});

const postSchema = z.discriminatedUnion('resource', [createZoneSchema, createPickupSchema]);

const patchSchema = z.discriminatedUnion('resource', [
  z.object({
    resource: z.literal('zone'),
    id: z.string().uuid(),
    name: z.string().trim().min(2).max(120).optional(),
    areasCovered: z.string().trim().max(500).optional(),
    fee: z.number().nonnegative().optional(),
    etaNote: z.string().trim().min(2).max(160).optional(),
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  }),
  z.object({
    resource: z.literal('pickup'),
    id: z.string().uuid(),
    name: z.string().trim().min(2).max(150).optional(),
    streetAddress: z.string().trim().min(3).max(300).optional(),
    city: z.string().trim().min(2).max(100).optional(),
    state: z.string().trim().min(2).max(100).optional(),
    phoneContact: z.string().trim().min(5).max(50).optional(),
    operatingHours: z.string().trim().min(2).max(255).optional(),
    pickupInstructions: z.string().trim().max(500).optional(),
    isActive: z.boolean().optional(),
  }),
  z.object({
    resource: z.literal('storefront_content'),
    storefrontContent: storefrontContentSchema,
  }),
]);

const deleteSchema = z.object({
  resource: z.enum(['zone', 'pickup']),
  id: z.string().uuid(),
});

function revalidateAllStorefront() {
  revalidateStorefrontCache();
  revalidatePath('/');
  revalidatePath('/shop');
  revalidatePath('/checkout');
  revalidatePath('/contact');
  revalidatePath('/policies');
  revalidatePath('/admin');
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = storeSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid settings payload.' },
        { status: 400 }
      );
    }

    const existing = await prisma.storeSettings.findFirst();
    const saved = existing
      ? await prisma.storeSettings.update({ where: { id: existing.id }, data: parsed.data })
      : await prisma.storeSettings.create({ data: parsed.data });

    revalidateAllStorefront();
    return NextResponse.json({ ok: true, storeSettings: saved });
  } catch (err) {
    console.error('[Admin Settings PUT] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to save store settings.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid payload.' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (input.resource === 'zone') {
      const rawSlug = slugifyBrandName(input.slug?.trim() || input.name);
      if (!rawSlug) {
        return NextResponse.json({ ok: false, error: 'Invalid delivery zone name.' }, { status: 400 });
      }
      const existing = await prisma.deliveryZone.findUnique({ where: { slug: rawSlug } });
      const finalSlug = existing ? `${rawSlug}-${Date.now().toString().slice(-4)}` : rawSlug;

      const created = await prisma.deliveryZone.create({
        data: {
          slug: finalSlug,
          name: input.name,
          areasCovered: input.areasCovered,
          fee: new Prisma.Decimal(input.fee),
          etaNote: input.etaNote,
          displayOrder: input.displayOrder,
          isActive: input.isActive,
        },
      });
      revalidateAllStorefront();
      return NextResponse.json({ ok: true, zone: mapPrismaDeliveryZone(created) });
    }

    const createdPickup = await prisma.storePickupLocation.create({
      data: {
        name: input.name,
        streetAddress: input.streetAddress,
        city: input.city,
        state: input.state,
        phoneContact: input.phoneContact,
        operatingHours: input.operatingHours,
        pickupInstructions: input.pickupInstructions,
        isActive: input.isActive,
      },
    });
    revalidateAllStorefront();
    return NextResponse.json({ ok: true, pickupLocation: createdPickup });
  } catch (err) {
    console.error('[Admin Settings POST] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to create entry.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid update payload.' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (input.resource === 'storefront_content') {
      let existing = await prisma.storeSettings.findFirst({ select: { id: true } });
      if (!existing) {
        existing = await prisma.storeSettings.create({
          data: {
            whatsappNumberRaw: DEFAULT_STORE_SETTINGS.whatsappNumberRaw,
            whatsappDisplay: DEFAULT_STORE_SETTINGS.whatsappDisplay,
            supportEmail: DEFAULT_STORE_SETTINGS.supportEmail,
            instagramHandle: DEFAULT_STORE_SETTINGS.instagramHandle,
            instagramUrl: DEFAULT_STORE_SETTINGS.instagramUrl,
            storeAddress: DEFAULT_STORE_SETTINGS.storeAddress,
            deliveryEstimateLagos: DEFAULT_STORE_SETTINGS.deliveryEstimateLagos,
            deliveryEstimateNationwide: DEFAULT_STORE_SETTINGS.deliveryEstimateNationwide,
            deliverySummaryShort: DEFAULT_STORE_SETTINGS.deliverySummaryShort,
            deliveryConditionsNote: DEFAULT_STORE_SETTINGS.deliveryConditionsNote,
            tickerText: DEFAULT_STORE_SETTINGS.tickerText,
          },
          select: { id: true },
        });
      }
      const jsonPayload = JSON.stringify(input.storefrontContent);
      await prisma.$executeRaw`
        UPDATE store_settings
        SET storefront_content_json = ${jsonPayload}::jsonb,
            updated_at = NOW()
        WHERE id = ${existing.id}::uuid
      `;
      revalidateAllStorefront();
      return NextResponse.json({ ok: true, storefrontContent: input.storefrontContent });
    }

    if (input.resource === 'zone') {
      const updated = await prisma.deliveryZone.update({
        where: { id: input.id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.areasCovered !== undefined ? { areasCovered: input.areasCovered } : {}),
          ...(input.fee !== undefined ? { fee: new Prisma.Decimal(input.fee) } : {}),
          ...(input.etaNote !== undefined ? { etaNote: input.etaNote } : {}),
          ...(input.displayOrder !== undefined ? { displayOrder: input.displayOrder } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        },
      });
      revalidateAllStorefront();
      return NextResponse.json({ ok: true, zone: mapPrismaDeliveryZone(updated) });
    }

    const updatedPickup = await prisma.storePickupLocation.update({
      where: { id: input.id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.streetAddress !== undefined ? { streetAddress: input.streetAddress } : {}),
        ...(input.city !== undefined ? { city: input.city } : {}),
        ...(input.state !== undefined ? { state: input.state } : {}),
        ...(input.phoneContact !== undefined ? { phoneContact: input.phoneContact } : {}),
        ...(input.operatingHours !== undefined ? { operatingHours: input.operatingHours } : {}),
        ...(input.pickupInstructions !== undefined
          ? { pickupInstructions: input.pickupInstructions }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
    revalidateAllStorefront();
    return NextResponse.json({ ok: true, pickupLocation: updatedPickup });
  } catch (err) {
    console.error('[Admin Settings PATCH] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to update entry.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = deleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid delete payload.' }, { status: 400 });
    }

    if (parsed.data.resource === 'zone') {
      const remaining = await prisma.deliveryZone.count({ where: { id: { not: parsed.data.id } } });
      if (remaining === 0) {
        return NextResponse.json(
          { ok: false, error: 'At least one delivery zone must remain.' },
          { status: 400 }
        );
      }
      await prisma.deliveryZone.delete({ where: { id: parsed.data.id } });
      revalidateAllStorefront();
      return NextResponse.json({ ok: true });
    }

    const orderRefCount = await prisma.order.count({
      where: { pickupLocationId: parsed.data.id },
    });
    if (orderRefCount > 0) {
      await prisma.storePickupLocation.update({
        where: { id: parsed.data.id },
        data: { isActive: false },
      });
      revalidateAllStorefront();
      return NextResponse.json({
        ok: true,
        deactivated: true,
        message: 'Location has existing orders, so it was deactivated instead of deleted.',
      });
    }

    await prisma.storePickupLocation.delete({ where: { id: parsed.data.id } });
    revalidateAllStorefront();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Admin Settings DELETE] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to delete entry.' }, { status: 500 });
  }
}
