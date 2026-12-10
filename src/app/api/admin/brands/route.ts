import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import { revalidateStorefrontCache } from '@/lib/catalog-service';
import { prisma } from '@/lib/prisma';
import { isSafeMediaUrl } from '@/lib/upload-validation';
import { normalizeBrandName, slugifyBrandName } from '@/types/commerce';

const createBrandSchema = z.object({
  name: z.string().trim().min(1, 'Brand name cannot be empty.').max(120),
});

const patchBrandSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(120).optional(),
  isActive: z.boolean().optional(),
  logoUrl: z
    .string()
    .trim()
    .max(2000)
    .refine((u) => !u || isSafeMediaUrl(u), 'Logo URL must use HTTPS or /images/.')
    .nullable()
    .optional(),
});

const deleteBrandSchema = z.object({
  id: z.string().uuid(),
  reassignToBrandId: z.string().uuid().optional(),
});

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = createBrandSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid brand name.' },
        { status: 400 }
      );
    }

    const cleanName = parsed.data.name.replace(/\s+/g, ' ').trim();
    const normalized = normalizeBrandName(cleanName);

    const existing = await prisma.brand.findUnique({
      where: { normalizedName: normalized },
    });
    if (existing) {
      return NextResponse.json(
        {
          ok: false,
          error: `Brand "${existing.name}" already exists. Duplicate brands are not allowed.`,
        },
        { status: 409 }
      );
    }

    const baseSlug = slugifyBrandName(cleanName) || `brand-${Date.now()}`;
    const slugMatch = await prisma.brand.findUnique({ where: { slug: baseSlug } });
    const slug = slugMatch ? `${baseSlug}-${Date.now().toString(36).slice(-3)}` : baseSlug;

    const created = await prisma.brand.create({
      data: {
        name: cleanName,
        normalizedName: normalized,
        slug,
        isActive: true,
      },
    });

    revalidateStorefrontCache();

    return NextResponse.json({
      ok: true,
      brand: {
        id: created.id,
        name: created.name,
        normalizedName: created.normalizedName,
        slug: created.slug,
        logoUrl: created.logoUrl ?? undefined,
        isActive: created.isActive,
        createdAt: created.createdAt.toISOString(),
      },
    });
  } catch (err) {
    console.error('[Admin Brands POST] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to create brand.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = patchBrandSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid brand update payload.' }, { status: 400 });
    }

    const { id, name, isActive, logoUrl } = parsed.data;
    const data: Record<string, unknown> = {};

    if (name !== undefined) {
      const cleanName = name.replace(/\s+/g, ' ').trim();
      const normalized = normalizeBrandName(cleanName);
      const duplicate = await prisma.brand.findFirst({
        where: { normalizedName: normalized, NOT: { id } },
      });
      if (duplicate) {
        return NextResponse.json(
          { ok: false, error: `Another brand named "${duplicate.name}" already exists.` },
          { status: 409 }
        );
      }
      data.name = cleanName;
      data.normalizedName = normalized;
      data.slug = slugifyBrandName(cleanName) || id;
    }

    if (isActive !== undefined) data.isActive = isActive;
    if (logoUrl !== undefined) data.logoUrl = logoUrl || null;

    const updated = await prisma.brand.update({
      where: { id },
      data,
    });

    revalidateStorefrontCache();

    return NextResponse.json({
      ok: true,
      brand: {
        id: updated.id,
        name: updated.name,
        normalizedName: updated.normalizedName,
        slug: updated.slug,
        logoUrl: updated.logoUrl ?? undefined,
        isActive: updated.isActive,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (err) {
    console.error('[Admin Brands PATCH] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to update brand.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin({ requireSuperAdmin: true });
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = deleteBrandSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid delete payload.' }, { status: 400 });
    }

    const { id, reassignToBrandId } = parsed.data;
    const target = await prisma.brand.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json({ ok: false, error: 'Brand not found.' }, { status: 404 });
    }

    const linkedCount = await prisma.product.count({ where: { brandId: id } });
    if (linkedCount > 0) {
      if (!reassignToBrandId || reassignToBrandId === id) {
        return NextResponse.json(
          {
            ok: false,
            affectedCount: linkedCount,
            error: `"${target.name}" is assigned to ${linkedCount} product(s). Reassign them first.`,
          },
          { status: 409 }
        );
      }

      const replacement = await prisma.brand.findUnique({ where: { id: reassignToBrandId } });
      if (!replacement) {
        return NextResponse.json(
          { ok: false, error: 'Selected replacement brand does not exist.' },
          { status: 400 }
        );
      }

      await prisma.$transaction(async (tx) => {
        await tx.product.updateMany({
          where: { brandId: id },
          data: { brandId: replacement.id },
        });
        await tx.brand.delete({ where: { id } });
      });
    } else {
      await prisma.brand.delete({ where: { id } });
    }

    revalidateStorefrontCache();
    return NextResponse.json({ ok: true, affectedCount: linkedCount });
  } catch (err) {
    console.error('[Admin Brands DELETE] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to delete brand.' }, { status: 500 });
  }
}
