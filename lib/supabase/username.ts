import { getSupabaseConfig } from './config.mjs';

export function normalizeUsername(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') return null;
  const username = value.trim().toLowerCase();
  return /^[a-z0-9_]{3,24}$/.test(username) ? username : null;
}

export async function signInByUsername(username: string, password: string) {
  const { url, key } = getSupabaseConfig();
  const response = await fetch(new URL('/functions/v1/username-sign-in', url), {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
    cache: 'no-store',
    redirect: 'manual',
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;
  const tokens = await response.json();
  return typeof tokens?.access_token === 'string' && typeof tokens?.refresh_token === 'string'
    ? { access_token: tokens.access_token, refresh_token: tokens.refresh_token }
    : null;
}
