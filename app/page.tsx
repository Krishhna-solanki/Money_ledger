import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { getSupabaseConfig } from '@/lib/supabase/config.mjs';

export default async function Page({ searchParams }: { searchParams: Promise<{ code?: string | string[] }> }) {
  const { code } = await searchParams;
  if (typeof code === 'string' && code) redirect('/auth/confirm?' + new URLSearchParams({ code }));

  const { url } = getSupabaseConfig();
  const projectRef = new URL(url).hostname.split('.')[0];
  const sessionCookie = `sb-${projectRef}-auth-token`;
  const cookieStore = await cookies();
  // The workspace route still verifies the session and checks membership.
  const hasSessionCookie = cookieStore.has(sessionCookie) || cookieStore.has(`${sessionCookie}.0`);
  redirect(hasSessionCookie ? '/workspace' : '/auth');
}
