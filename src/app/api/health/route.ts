import { NextResponse } from 'next/server';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true, mode: 'seed-fallback', db: 'not_configured' });
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, mode: 'database', db: 'connected' });
  } catch (err) {
    console.error('[Health] DB check failed:', err);
    return NextResponse.json({ ok: false, db: 'error' }, { status: 500 });
  }
}
