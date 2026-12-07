import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const updateCategorySchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(1000).optional(),
  imageUrl: z.string().trim().max(2000).optional(),
});

export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = updateCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid category payload.' }, { status: 400 });
    }

    const { id, ...patch } = parsed.data;
    const updated = await prisma.category.update({
      where: { id },
      data: patch,
    });

    return NextResponse.json({ ok: true, category: updated });
  } catch (err) {
    console.error('[Admin Categories PATCH] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to update category.' }, { status: 500 });
  }
}
