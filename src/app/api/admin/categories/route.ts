import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import { revalidateStorefrontCache } from '@/lib/catalog-service';
import { prisma } from '@/lib/prisma';
import { isSafeMediaUrl } from '@/lib/upload-validation';
import { slugifyBrandName } from '@/types/commerce';

const safeOptionalMediaUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((u) => !u || isSafeMediaUrl(u), 'Image URL must use HTTPS or /images/.')
  .optional()
  .nullable();

const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(500).default(''),
  subCategories: z.array(z.string().trim().min(1)).default([]),
  sizeScale: z.array(z.string().trim().min(1)).default([]),
  imageUrl: safeOptionalMediaUrl,
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

const patchSchema = z.discriminatedUnion('target', [
  z.object({
    target: z.literal('category'),
    id: z.string().uuid(),
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(500).optional(),
    subCategories: z.array(z.string().trim().min(1)).optional(),
    sizeScale: z.array(z.string().trim().min(1)).optional(),
    imageUrl: safeOptionalMediaUrl,
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  }),
  z.object({
    target: z.literal('collection'),
    id: z.string().uuid(),
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(500).optional(),
    bannerUrl: safeOptionalMediaUrl,
    isFeatured: z.boolean().optional(),
  }),
]);

const deleteCategorySchema = z.object({
  id: z.string().uuid(),
});

function revalidateCatalogPaths() {
  revalidateStorefrontCache();
  revalidatePath('/');
  revalidatePath('/shop');
  revalidatePath('/categories');
  revalidatePath('/admin');
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = createCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid category payload.' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const rawSlug = slugifyBrandName(input.slug?.trim() || input.name);
    if (!rawSlug) {
      return NextResponse.json({ ok: false, error: 'Invalid category slug.' }, { status: 400 });
    }

    const existing = await prisma.category.findUnique({ where: { slug: rawSlug } });
    if (existing) {
      return NextResponse.json(
        { ok: false, error: `Category slug "${rawSlug}" already exists.` },
        { status: 409 }
      );
    }

    const created = await prisma.category.create({
      data: {
        name: input.name,
        slug: rawSlug,
        description: input.description,
        subCategories: input.subCategories,
        sizeScale: input.sizeScale.length > 0 ? input.sizeScale : ['S', 'M', 'L', 'XL'],
        imageUrl: input.imageUrl || '/images/prod-set-terracotta.jpg',
        displayOrder: input.displayOrder,
        isActive: input.isActive,
      },
    });

    revalidateCatalogPaths();
    return NextResponse.json({ ok: true, category: created });
  } catch (err) {
    console.error('[Admin Categories POST] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to create category.' }, { status: 500 });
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
    if (input.target === 'collection') {
      const updatedCol = await prisma.collection.update({
        where: { id: input.id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.bannerUrl !== undefined ? { bannerUrl: input.bannerUrl || null } : {}),
          ...(input.isFeatured !== undefined ? { isFeatured: input.isFeatured } : {}),
        },
      });
      revalidateCatalogPaths();
      return NextResponse.json({ ok: true, collection: updatedCol });
    }

    const updatedCat = await prisma.category.update({
      where: { id: input.id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.subCategories !== undefined ? { subCategories: input.subCategories } : {}),
        ...(input.sizeScale !== undefined ? { sizeScale: input.sizeScale } : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
        ...(input.displayOrder !== undefined ? { displayOrder: input.displayOrder } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });

    revalidateCatalogPaths();
    return NextResponse.json({ ok: true, category: updatedCat });
  } catch (err) {
    console.error('[Admin Categories PATCH] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to update category.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin({ requireSuperAdmin: true });
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = deleteCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid category ID.' }, { status: 400 });
    }

    const linkedProducts = await prisma.product.count({ where: { categoryId: parsed.data.id } });
    if (linkedProducts > 0) {
      return NextResponse.json(
        {
          ok: false,
          error: `${linkedProducts} product(s) are linked to this category. Move them to another category or deactivate this category instead.`,
        },
        { status: 409 }
      );
    }

    await prisma.category.delete({ where: { id: parsed.data.id } });
    revalidateCatalogPaths();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Admin Categories DELETE] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to delete category.' }, { status: 500 });
  }
}
