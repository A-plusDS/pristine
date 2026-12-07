import { NextResponse } from 'next/server';
import { getStorefrontBootstrap } from '@/lib/catalog-service';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await getStorefrontBootstrap();
    return NextResponse.json(data);
  } catch (err) {
    console.error('[Storefront Bootstrap] Error:', err);
    return NextResponse.json({ error: 'Failed to load storefront catalog' }, { status: 500 });
  }
}
