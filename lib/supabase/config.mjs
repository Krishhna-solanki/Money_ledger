export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !key) {
    throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local.');
  }
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url)) {
    throw new Error('Use the hosted Supabase Project URL shown in the Connect dialog.');
  }
  if (!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key)) {
    throw new Error('Use the Supabase publishable key from the Connect dialog.');
  }

  return { url: new URL(url).origin, key };
}
