import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isSupabaseConfigured } from '@/lib/supabase/server';

const forgotSchema = z.object({
  email: z.string().trim().email('Please enter a valid work email address.').max(255),
});

const GENERIC_SUCCESS_MESSAGE =
  'If an active admin account matches that email, a password reset link has been sent to your inbox.';

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const ipLimit = checkRateLimit(`admin-forgot-ip:${ip}`, {
    limit: 6,
    windowMs: 15 * 60 * 1000,
  });
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many reset attempts. Please wait a few minutes and try again.' },
      { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } }
    );
  }

  if (!isSupabaseConfigured() || !isDatabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: 'Authentication service is not configured.' },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid email address.' },
        { status: 400 }
      );
    }

    const cleanEmail = parsed.data.email.toLowerCase();
    const emailLimit = checkRateLimit(`admin-forgot-email:${cleanEmail}`, {
      limit: 3,
      windowMs: 15 * 60 * 1000,
    });
    if (!emailLimit.allowed) {
      return NextResponse.json({ ok: true, message: GENERIC_SUCCESS_MESSAGE });
    }

    // Verify this email belongs to an active SUPER_ADMIN or STAFF in PostgreSQL
    const adminUser = await prisma.user.findFirst({
      where: {
        email: cleanEmail,
        isActive: true,
        role: { in: ['SUPER_ADMIN', 'STAFF'] },
      },
      select: { id: true },
    });

    if (!adminUser) {
      return NextResponse.json({ ok: true, message: GENERIC_SUCCESS_MESSAGE });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!.trim();
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim();
    const configuredSite = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
    const baseOrigin = configuredSite || request.nextUrl.origin;
    const redirectTo = `${baseOrigin}/admin/login?recovery=1`;

    // Stateless implicit recovery link works across browsers/devices without local PKCE cookies
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        flowType: 'implicit',
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo });
    if (error) {
      console.error('[Admin Forgot Password] Supabase recovery error:', error.message);
      if (error.status === 429) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Email cooldown active on Supabase free SMTP. Please wait briefly and try again.',
          },
          { status: 429 }
        );
      }
    }

    return NextResponse.json({ ok: true, message: GENERIC_SUCCESS_MESSAGE });
  } catch (err) {
    console.error('[Admin Forgot Password] Unexpected error:', err);
    return NextResponse.json(
      { ok: false, error: 'Could not process password reset request right now.' },
      { status: 500 }
    );
  }
}
