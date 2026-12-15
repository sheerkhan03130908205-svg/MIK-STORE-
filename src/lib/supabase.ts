import { createClient } from '@supabase/supabase-js';

export const SUPABASE_PROJECT_ID = 'ysigcmoaoxnctwwsdsxr';
export const SUPABASE_STORAGE_BUCKET = 'product-images';

const FALLBACK_SUPABASE_URL = `https://${SUPABASE_PROJECT_ID}.supabase.co`;
const FALLBACK_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlzaWdjbW9hb3huY3R3d3Nkc3hyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyNzA2MjcsImV4cCI6MjExMjg0NjYyN30.95FF9OMUSrkgSVehpLWXHFAU2R0mzMtAFKNL_pRCmYs';

const envUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

const supabaseUrl = envUrl && /^https?:\/\//i.test(envUrl) ? envUrl : FALLBACK_SUPABASE_URL;
const supabaseAnonKey =
  envKey && envKey.startsWith('eyJ') && envKey !== 'VITE_SUPABASE_ANON_KEY'
    ? envKey
    : FALLBACK_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export function getProductStoragePublicUrl(path: string): string {
  const { data } = supabase.storage.from(SUPABASE_STORAGE_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
