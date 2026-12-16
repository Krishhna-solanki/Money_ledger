const url = Deno.env.get('SUPABASE_URL');
const legacyAnon = Deno.env.get('SUPABASE_ANON_KEY');
const legacyService = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const publishableKeys = Object.values(JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? '{}'));
const secretKeys = Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}'));
const serviceKey = secretKeys[0] ?? legacyService;

function json(body, status) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

function failed(status = 401) {
  return json({ error: 'Sign-in failed.' }, status);
}

Deno.serve(async request => {
  if (request.method !== 'POST') return failed(405);
  const key = request.headers.get('apikey');
  if (!key || !(key === legacyAnon || publishableKeys.includes(key))) return failed();
  if (!url || !serviceKey) return failed(503);

  try {
    const { username, password } = await request.json();
    if (typeof username !== 'string' || !/^[a-z0-9_]{3,24}$/.test(username)
      || typeof password !== 'string' || !password || password.length > 4096) return failed();

    const lookupHeaders = { apikey: serviceKey, 'Content-Type': 'application/json' };
    if (serviceKey === legacyService) lookupHeaders.Authorization = 'Bearer ' + serviceKey;
    const lookup = await fetch(new URL('/rest/v1/rpc/resolve_username_for_login', url), {
      method: 'POST',
      headers: lookupHeaders,
      body: JSON.stringify({ p_username: username }),
      redirect: 'error',
      signal: AbortSignal.timeout(4500),
    });
    if (!lookup.ok) return failed(503);
    const email = await lookup.json();
    const found = typeof email === 'string' && email.length > 0;

    // Leave password checks, rate limiting and session issuance with Supabase Auth.
    const auth = await fetch(new URL('/auth/v1/token?grant_type=password', url), {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: found ? email : 'unavailable-username@money-khata.invalid', password }),
      redirect: 'error',
      signal: AbortSignal.timeout(4500),
    });
    if (!auth.ok || !found) return failed(auth.status === 429 ? 429 : 401);
    const { access_token, refresh_token } = await auth.json();
    if (typeof access_token !== 'string' || typeof refresh_token !== 'string') return failed(503);
    return json({ access_token, refresh_token }, 200);
  } catch {
    return failed();
  }
});
