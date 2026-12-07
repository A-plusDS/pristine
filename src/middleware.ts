import { NextRequest, NextResponse } from 'next/server';
import { updateSupabaseSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/admin')) {
    const { response, user, aal } = await updateSupabaseSession(request);

    if (pathname === '/admin/login') {
      return response;
    }

    const supabaseConfigured = Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
        !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('[PROJECT-REF]')
    );

    if (supabaseConfigured && !user) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (supabaseConfigured && process.env.REQUIRE_ADMIN_MFA === 'true' && aal !== 'aal2') {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('mfa', 'required');
      return NextResponse.redirect(loginUrl);
    }

    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
