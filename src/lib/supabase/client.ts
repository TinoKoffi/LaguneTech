/**
 * Configuration Supabase prête pour le déploiement en production.
 * Aucune clé secrète (SERVICE_ROLE) ne doit être exposée côté navigateur.
 */

export interface SupabaseEnvConfig {
  url: string;
  anonKey: string;
  isConfigured: boolean;
}

export function getSupabaseConfig(): SupabaseEnvConfig {
  const url = import.meta.env.VITE_SUPABASE_URL || '';
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
  const isConfigured =
    Boolean(url && anonKey) &&
    !url.includes('VOTRE_PROJET') &&
    !anonKey.includes('VOTRE_CLE');

  return { url, anonKey, isConfigured };
}
