import { NextResponse } from 'next/server';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server';

export async function GET() {
  if (!isSupabaseConfigured() || !isDatabaseConfigured()) {
    return NextResponse.json({ ok: false, isAdmin: false }, { status: 503 });
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user: authUser },
      error,
    } = await supabase.auth.getUser();

    if (error || !authUser || !authUser.email) {
      return NextResponse.json({ ok: false, isAdmin: false }, { status: 401 });
    }

    const dbUser = await prisma.user.findFirst({
      where: {
        OR: [
          { supabaseAuthId: authUser.id },
          { email: authUser.email.toLowerCase() },
        ],
        isActive: true,
        role: { in: ['SUPER_ADMIN', 'STAFF'] },
      },
      select: { id: true, email: true, role: true },
    });

    if (!dbUser) {
      return NextResponse.json({ ok: false, isAdmin: false }, { status: 403 });
    }

    return NextResponse.json({
      ok: true,
      isAdmin: true,
      email: dbUser.email ?? authUser.email,
      role: dbUser.role,
    });
  } catch {
    return NextResponse.json({ ok: false, isAdmin: false }, { status: 500 });
  }
}
