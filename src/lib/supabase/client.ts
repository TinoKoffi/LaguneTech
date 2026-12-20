import { createClient } from '@supabase/supabase-js';

/** Only public, browser-safe credentials belong in VITE_ variables. */
export function getSupabaseConfig() {
  const url = import.meta.env.VITE_SUPABASE_URL || '';
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
  return {
    url,
    anonKey,
    isConfigured: Boolean(url && anonKey && !url.includes('VOTRE_PROJET') && !anonKey.includes('VOTRE_CLE')),
  };
}

const config = getSupabaseConfig();
export const supabase = config.isConfigured ? createClient(config.url, config.anonKey) : null;
