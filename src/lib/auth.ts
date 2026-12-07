import { NextResponse } from 'next/server';
import { prisma, isDatabaseConfigured } from '@/lib/prisma';
import { createSupabaseServerClient, isSupabaseConfigured } from '@/lib/supabase/server';

export type AdminRole = 'SUPER_ADMIN' | 'STAFF';

export interface AdminSession {
  userId: string;
  supabaseAuthId: string;
  email: string;
  name: string;
  role: AdminRole;
  aal: string | null;
}

export async function getAdminSession(): Promise<AdminSession | null> {
  if (!isSupabaseConfigured() || !isDatabaseConfigured()) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user: authUser },
    error,
  } = await supabase.auth.getUser();

  if (error || !authUser || !authUser.email) {
    return null;
  }

  const requireMfa = process.env.REQUIRE_ADMIN_MFA === 'true';
  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const currentAal = aalData?.currentLevel ?? null;

  if (requireMfa && currentAal !== 'aal2') {
    return null;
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
  });

  if (!dbUser) {
    return null;
  }

  if (!dbUser.supabaseAuthId) {
    await prisma.user.update({
      where: { id: dbUser.id },
      data: { supabaseAuthId: authUser.id },
    });
  }

  return {
    userId: dbUser.id,
    supabaseAuthId: authUser.id,
    email: dbUser.email ?? authUser.email,
    name: `${dbUser.firstName} ${dbUser.lastName}`.trim(),
    role: dbUser.role as AdminRole,
    aal: currentAal,
  };
}

export async function requireAdmin(options?: {
  requireSuperAdmin?: boolean;
}): Promise<{ ok: true; session: AdminSession } | { ok: false; response: NextResponse }> {
  if (!isSupabaseConfigured() || !isDatabaseConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Admin authentication and database must be configured.' },
        { status: 503 }
      ),
    };
  }

  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }

  if (options?.requireSuperAdmin && session.role !== 'SUPER_ADMIN') {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Forbidden: SUPER_ADMIN privileges required.' },
        { status: 403 }
      ),
    };
  }

  return { ok: true, session };
}
