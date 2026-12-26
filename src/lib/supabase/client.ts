import { createBrowserClient } from '@supabase/ssr';

export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return {
    url: url && !url.includes('your-project-ref') ? url : null,
    key: key && !key.includes('your_key_here') && !key.includes('your_anon_key') ? key : null,
  };
}

export function isSupabaseConfigured(): boolean {
  const { url, key } = getSupabaseConfig();
  return Boolean(url && key);
}

export function createClient() {
  const { url, key } = getSupabaseConfig();
  if (!url || !key) {
    throw new Error('Supabase environment variables are not configured.');
  }
  return createBrowserClient(url, key);
}
