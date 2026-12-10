import { NextRequest, NextResponse } from 'next/server';
import { revalidateStorefrontCache } from '@/lib/catalog-service';
import { releaseExpiredInventoryHolds } from '@/lib/inventory-holds';
import { isDatabaseConfigured } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

async function handleReleaseHolds(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get('authorization');

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true, released: 0, mode: 'seed-fallback' });
  }

  const releasedCount = await releaseExpiredInventoryHolds();
  if (releasedCount > 0) revalidateStorefrontCache();
  return NextResponse.json({ ok: true, released: releasedCount });
}

export async function POST(request: NextRequest) {
  return handleReleaseHolds(request);
}

export async function GET(request: NextRequest) {
  return handleReleaseHolds(request);
}
