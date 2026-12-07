import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { ProfileData } from './store';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
/** Облачный режим включается, если в .env заданы VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;
export const cloudEnabled = !!supabase;

export async function cloudLoad(uid: string): Promise<ProfileData | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('progress').select('data').eq('user_id', uid).maybeSingle();
  if (error) throw error;
  return (data?.data as ProfileData) ?? null;
}
export async function cloudSave(uid: string, p: ProfileData) {
  if (!supabase) return;
  const { error } = await supabase.from('progress').upsert({ user_id: uid, data: p, updated_at: new Date().toISOString() });
  if (error) throw error;
}
