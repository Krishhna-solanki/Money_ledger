import { createBrowserClient } from '@supabase/ssr';
import { getSupabaseConfig } from './config.mjs';

export function createSupabaseClient() {
  const { url, key } = getSupabaseConfig();
  return createBrowserClient(url, key);
}
