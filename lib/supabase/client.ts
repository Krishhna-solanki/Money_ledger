import { createBrowserClient } from '@supabase/ssr';
import { getSupabaseConfig } from './config.mjs';
import type { Database } from './database.types';

export function createSupabaseClient() {
  const { url, key } = getSupabaseConfig();
  return createBrowserClient<Database>(url, key);
}
