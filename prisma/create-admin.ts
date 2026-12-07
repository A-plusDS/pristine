/**
 * One-time CLI bootstrap script to provision an initial SUPER_ADMIN (or STAFF) account
 * in Supabase Auth + PostgreSQL `users` table without hardcoding any credentials.
 *
 * Usage:
 *   ADMIN_EMAIL=owner@pristinefashioncloset.com ADMIN_PASSWORD="..." ADMIN_NAME="Owner" npx tsx prisma/create-admin.ts
 */
import { createClient } from '@supabase/supabase-js';
import { PrismaClient, UserRole } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const fullName = (process.env.ADMIN_NAME ?? 'Pristine Owner').trim();
  const roleArg = (process.env.ADMIN_ROLE ?? 'SUPER_ADMIN').toUpperCase();
  const role: UserRole = roleArg === 'STAFF' ? 'STAFF' : 'SUPER_ADMIN';

  if (!supabaseUrl || !serviceKey) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
  }
  if (!email || !password || password.length < 12) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD (min 12 chars) are required.');
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers();
  if (listErr) throw listErr;

  let authUser = listData.users.find((u) => u.email?.toLowerCase() === email);
  if (!authUser) {
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, role },
    });
    if (createErr || !created.user) {
      throw createErr ?? new Error('Failed to create Supabase auth user');
    }
    authUser = created.user;
    console.log(`Created Supabase Auth user: ${authUser.id}`);
  } else {
    console.log(`Found existing Supabase Auth user: ${authUser.id}`);
  }

  const [firstName, ...rest] = fullName.split(/\s+/);
  const lastName = rest.join(' ') || 'Admin';

  const dbUser = await prisma.user.upsert({
    where: { email },
    update: {
      supabaseAuthId: authUser.id,
      firstName,
      lastName,
      role,
      isActive: true,
    },
    create: {
      supabaseAuthId: authUser.id,
      email,
      firstName,
      lastName,
      role,
      isActive: true,
    },
  });

  console.log(`Provisioned ${dbUser.role} in PostgreSQL: ${dbUser.email} (${dbUser.id})`);
}

main()
  .catch((err) => {
    console.error('Admin bootstrap error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
