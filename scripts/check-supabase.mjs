import { getSupabaseConfig } from '../lib/supabase/config.mjs';

async function checkConnection() {
  const { url, key } = getSupabaseConfig();
  let response;
  try {
    response = await fetch(new URL('/auth/v1/settings', url), {
      headers: { apikey: key },
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new Error('Could not reach Supabase. Check your network and confirm the project is active.');
  }

  if (response.status === 401 || response.status === 403) {
    throw new Error('Supabase rejected the credentials. Copy the URL and publishable key from the same project.');
  }
  if (!response.ok) {
    throw new Error(`Supabase returned HTTP ${response.status}. Confirm the project is active and retry.`);
  }

  console.log('Supabase connection verified. The Auth API accepted the configured publishable key.');
}

try {
  await checkConnection();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
