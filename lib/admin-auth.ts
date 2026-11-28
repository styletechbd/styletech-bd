
import 'server-only';

import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase-server';

export async function requireAdmin() {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  const adminEmail = process.env.ADMIN_EMAIL
    ?.trim()
    .toLowerCase();

  const isAuthorized =
    !error &&
    !!user?.email &&
    !!adminEmail &&
    user.email.toLowerCase() === adminEmail;

  if (!isAuthorized) {
    redirect('/admin/login');
  }

  return user;
}
