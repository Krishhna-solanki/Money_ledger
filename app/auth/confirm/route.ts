import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get('code');
  const tokenHash = params.get('token_hash');
  const type = params.get('type');
  const recovery = type === 'recovery' || params.get('flow') === 'recovery' ||
    (code !== null && request.cookies.get('money-khata-recovery')?.value === '1');
  const supabase = await createSupabaseServerClient();
  const result = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && (type === 'email' || type === 'recovery')
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : null;
  const target = !result || result.error || !result.data.session
    ? '/auth?status=link-failed'
    : recovery ? '/auth/update-password' : '/workspace';
  const response = NextResponse.redirect(new URL(target, request.url));
  response.cookies.delete('money-khata-recovery');
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}
