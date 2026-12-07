import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { getAdminBootstrap } from '@/lib/catalog-service';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  try {
    const data = await getAdminBootstrap();
    return NextResponse.json({ ...data, session: auth.session });
  } catch (err) {
    console.error('[Admin Bootstrap] Error:', err);
    return NextResponse.json({ error: 'Failed to load admin data' }, { status: 500 });
  }
}
