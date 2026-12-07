import React from 'react';
import { redirect } from 'next/navigation';
import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';
import { AdminSession, getAdminSession } from '@/lib/auth';
import { getAdminBootstrap } from '@/lib/catalog-service';
import { isDatabaseConfigured } from '@/lib/prisma';
import { isSupabaseConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const authConfigured = isSupabaseConfigured() && isDatabaseConfigured();
  let session: AdminSession | null = null;

  if (authConfigured) {
    session = await getAdminSession();
    if (!session) {
      redirect('/admin/login');
    }
  } else if (process.env.NODE_ENV === 'production') {
    redirect('/admin/login');
  }

  const initialData = await getAdminBootstrap();

  return (
    <AdminDashboardClient
      initialData={initialData}
      session={
        session ?? {
          userId: 'preview',
          supabaseAuthId: 'preview',
          email: 'preview@pristinefashioncloset.com',
          name: 'Local Preview Mode',
          role: 'SUPER_ADMIN',
          aal: null,
        }
      }
    />
  );
}
