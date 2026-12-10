import { Prisma } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import { revalidateStorefrontCache } from '@/lib/catalog-service';
import { prisma } from '@/lib/prisma';
import { isSafeMediaUrl } from '@/lib/upload-validation';

const variantSchema = z.object({
  id: z.string().optional(),
  sku: z.string().trim().min(1).max(100),
  barcode: z.string().trim().max(100).optional(),
  size: z.string().trim().min(1).max(50),
  colorName: z.string().trim().min(1).max(80),
  colorHex: z.string().trim().min(4).max(16),
  priceOverride: z.number().positive().optional().nullable(),
  stockQuantity: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(0).default(3),
  isActive: z.boolean().default(true),
});

const imageSchema = z.object({
  id: z.string().optional(),
  url: z.string().trim().min(1).refine(isSafeMediaUrl, 'Image URL must use HTTPS or /images/.'),
  alt: z.string().trim().max(255).optional(),
  colorName: z.string().trim().max(80).optional(),
  isPrimary: z.boolean().optional(),
});

const saveProductSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(280),
  title: z.string().trim().min(2).max(255),
  brandId: z.string().uuid(),
  categorySlug: z.string().trim().min(1),
  subCategory: z.string().trim().max(120).default(''),
  collections: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  description: z.string().trim().min(1),
  detailsMaterial: z.string().trim().default(''),
  careInstructions: z.string().trim().default(''),
  basePrice: z.number().nonnegative(),
  salePrice: z.number().positive().optional().nullable(),
  isPriceVisible: z.boolean(),
  isPublished: z.boolean(),
  isFeatured: z.boolean(),
  badge: z.string().trim().max(60).optional().nullable(),
  hasDemoVideo: z.boolean().optional(),
  videoCaption: z.string().trim().max(255).optional().nullable(),
  videoUrl: z
    .string()
    .trim()
    .max(2000)
    .refine((u) => !u || isSafeMediaUrl(u), 'Video URL must use HTTPS.')
    .optional()
    .nullable(),
  images: z.array(imageSchema).min(1),
  variants: z.array(variantSchema).min(1),
});

const patchProductSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(['togglePriceVisibility', 'togglePublished', 'updateVariantStock']),
  variantId: z.string().uuid().optional(),
  newStock: z.number().int().min(0).optional(),
});

const deleteProductSchema = z.object({
  id: z.string().uuid(),
});

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = saveProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid product payload.' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const [category, dbCollections] = await Promise.all([
      prisma.category.findUnique({ where: { slug: input.categorySlug } }),
      prisma.collection.findMany({ where: { slug: { in: input.collections } } }),
    ]);

    if (!category) {
      return NextResponse.json({ ok: false, error: 'Invalid category.' }, { status: 400 });
    }

    const saved = await prisma.$transaction(async (tx) => {
      if (input.id) {
        const existing = await tx.product.findUnique({ where: { id: input.id } });
        if (existing) {
          await tx.productCollectionMap.deleteMany({ where: { productId: existing.id } });
          await tx.productImage.deleteMany({ where: { productId: existing.id } });

          const existingVariants = await tx.productVariant.findMany({
            where: { productId: existing.id },
          });
          const incomingIds = new Set(
            input.variants.map((v) => v.id).filter((id): id is string => Boolean(id))
          );

          // Deactivate removed variants safely if referenced by orders, delete if unreferenced
          for (const ev of existingVariants) {
            if (!incomingIds.has(ev.id)) {
              const orderRefCount = await tx.orderItem.count({ where: { variantId: ev.id } });
              if (orderRefCount > 0) {
                await tx.productVariant.update({
                  where: { id: ev.id },
                  data: { isActive: false },
                });
              } else {
                await tx.productVariant.delete({ where: { id: ev.id } });
              }
            }
          }

          for (const v of input.variants) {
            if (v.id && existingVariants.some((ev) => ev.id === v.id)) {
              await tx.productVariant.update({
                where: { id: v.id },
                data: {
                  sku: v.sku,
                  barcode: v.barcode ?? null,
                  size: v.size,
                  colorName: v.colorName,
                  colorHex: v.colorHex,
                  priceOverride:
                    v.priceOverride && v.priceOverride > 0
                      ? new Prisma.Decimal(v.priceOverride)
                      : null,
                  stockQuantity: v.stockQuantity,
                  lowStockThreshold: v.lowStockThreshold,
                  isActive: v.isActive,
                },
              });
            } else {
              await tx.productVariant.create({
                data: {
                  productId: existing.id,
                  sku: v.sku,
                  barcode: v.barcode ?? null,
                  size: v.size,
                  colorName: v.colorName,
                  colorHex: v.colorHex,
                  priceOverride:
                    v.priceOverride && v.priceOverride > 0
                      ? new Prisma.Decimal(v.priceOverride)
                      : null,
                  stockQuantity: v.stockQuantity,
                  lowStockThreshold: v.lowStockThreshold,
                  isActive: v.isActive,
                },
              });
            }
          }

          return tx.product.update({
            where: { id: existing.id },
            data: {
              title: input.title,
              brandId: input.brandId,
              categoryId: category.id,
              subCategory: input.subCategory,
              description: input.description,
              detailsMaterial: input.detailsMaterial,
              careInstructions: input.careInstructions,
              tags: input.tags,
              basePrice: new Prisma.Decimal(input.basePrice),
              salePrice:
                input.salePrice && input.salePrice > 0
                  ? new Prisma.Decimal(input.salePrice)
                  : null,
              isPriceVisible: input.isPriceVisible,
              isPublished: input.isPublished,
              isFeatured: input.isFeatured,
              badge: input.badge || null,
              hasDemoVideo: Boolean(input.hasDemoVideo),
              videoCaption: input.videoCaption || null,
              videoUrl: input.videoUrl || null,
              images: {
                create: input.images.map((img, idx) => ({
                  imageUrl: img.url,
                  altText: img.alt || input.title,
                  colorName: img.colorName || null,
                  displayOrder: idx,
                  isPrimary: Boolean(img.isPrimary ?? idx === 0),
                })),
              },
              collections: {
                create: dbCollections.map((c) => ({ collectionId: c.id })),
              },
            },
          });
        }
      }

      return tx.product.create({
        data: {
          slug: input.slug,
          title: input.title,
          brandId: input.brandId,
          categoryId: category.id,
          subCategory: input.subCategory,
          description: input.description,
          detailsMaterial: input.detailsMaterial,
          careInstructions: input.careInstructions,
          tags: input.tags,
          basePrice: new Prisma.Decimal(input.basePrice),
          salePrice:
            input.salePrice && input.salePrice > 0
              ? new Prisma.Decimal(input.salePrice)
              : null,
          isPriceVisible: input.isPriceVisible,
          isPublished: input.isPublished,
          isFeatured: input.isFeatured,
          badge: input.badge || null,
          hasDemoVideo: Boolean(input.hasDemoVideo),
          videoCaption: input.videoCaption || null,
          videoUrl: input.videoUrl || null,
          images: {
            create: input.images.map((img, idx) => ({
              imageUrl: img.url,
              altText: img.alt || input.title,
              colorName: img.colorName || null,
              displayOrder: idx,
              isPrimary: Boolean(img.isPrimary ?? idx === 0),
            })),
          },
          variants: {
            create: input.variants.map((v) => ({
              sku: v.sku,
              barcode: v.barcode ?? null,
              size: v.size,
              colorName: v.colorName,
              colorHex: v.colorHex,
              priceOverride:
                v.priceOverride && v.priceOverride > 0
                  ? new Prisma.Decimal(v.priceOverride)
                  : null,
              stockQuantity: v.stockQuantity,
              lowStockThreshold: v.lowStockThreshold,
              isActive: v.isActive,
            })),
          },
          collections: {
            create: dbCollections.map((c) => ({ collectionId: c.id })),
          },
        },
      });
    });

    revalidateStorefrontCache();
    revalidatePath('/');
    revalidatePath('/shop');
    revalidatePath('/brands');
    revalidatePath(`/product/${saved.slug}`);

    return NextResponse.json({ ok: true, id: saved.id, slug: saved.slug });
  } catch (err) {
    console.error('[Admin Products POST] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to save product.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = patchProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid product action.' }, { status: 400 });
    }

    const { id, action, variantId, newStock } = parsed.data;
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) {
      return NextResponse.json({ ok: false, error: 'Product not found.' }, { status: 404 });
    }

    if (action === 'togglePriceVisibility') {
      const updated = await prisma.product.update({
        where: { id },
        data: { isPriceVisible: !product.isPriceVisible },
      });
      revalidateStorefrontCache();
      revalidatePath('/');
      revalidatePath('/shop');
      revalidatePath(`/product/${updated.slug}`);
      return NextResponse.json({ ok: true, isPriceVisible: updated.isPriceVisible });
    }

    if (action === 'togglePublished') {
      const updated = await prisma.product.update({
        where: { id },
        data: { isPublished: !product.isPublished },
      });
      revalidateStorefrontCache();
      revalidatePath('/');
      revalidatePath('/shop');
      revalidatePath('/brands');
      return NextResponse.json({ ok: true, isPublished: updated.isPublished });
    }

    if (action === 'updateVariantStock' && variantId && newStock !== undefined) {
      const existingVariant = await prisma.productVariant.findUnique({ where: { id: variantId } });
      if (!existingVariant || existingVariant.productId !== id) {
        return NextResponse.json({ ok: false, error: 'Variant not found.' }, { status: 404 });
      }
      const delta = newStock - existingVariant.stockQuantity;
      await prisma.$transaction(async (tx) => {
        await tx.productVariant.update({
          where: { id: variantId },
          data: { stockQuantity: newStock },
        });
        await tx.inventoryLog.create({
          data: {
            variantId,
            changeType: delta >= 0 ? 'MANUAL_RESTOCK' : 'DAMAGE_WRITE_OFF',
            quantityChanged: delta,
            balanceAfter: newStock,
            createdBy: auth.session.userId,
          },
        });
      });
      revalidateStorefrontCache();
      return NextResponse.json({ ok: true, stockQuantity: newStock });
    }

    return NextResponse.json({ ok: false, error: 'Unsupported action.' }, { status: 400 });
  } catch (err) {
    console.error('[Admin Products PATCH] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to update product.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAdmin({ requireSuperAdmin: true });
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = deleteProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid delete payload.' }, { status: 400 });
    }

    const orderItemCount = await prisma.orderItem.count({
      where: { productId: parsed.data.id },
    });

    if (orderItemCount > 0) {
      // Preserve historical order references by unpublishing instead of hard delete
      await prisma.product.update({
        where: { id: parsed.data.id },
        data: { isPublished: false },
      });
      revalidateStorefrontCache();
      return NextResponse.json({
        ok: true,
        archived: true,
        message: 'Product has historical orders and was unpublished to preserve records.',
      });
    }

    await prisma.product.delete({ where: { id: parsed.data.id } });
    revalidateStorefrontCache();
    revalidatePath('/');
    revalidatePath('/shop');
    revalidatePath('/brands');
    return NextResponse.json({ ok: true, archived: false });
  } catch (err) {
    console.error('[Admin Products DELETE] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to delete product.' }, { status: 500 });
  }
}
