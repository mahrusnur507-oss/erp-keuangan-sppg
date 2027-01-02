import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string)
  : null;

export async function cekKoneksiSupabase() {
  if (!supabase) {
    return { ok: false, pesan: "VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum dipasang di Cloudflare" };
  }
  const { error } = await supabase.from("profil_sppg").select("id").limit(1);
  if (error) return { ok: false, pesan: error.message };
  return { ok: true, pesan: "Terhubung ke Supabase" };
}

export async function simpanAppData(sppgId: string, kunci: string, data: unknown, pengguna?: string) {
  if (!supabase) throw new Error("Supabase belum terhubung");
  const { error } = await supabase
    .from("app_data")
    .upsert(
      { sppg_id: sppgId, kunci, data, updated_by: pengguna ?? null, updated_at: new Date().toISOString() },
      { onConflict: "sppg_id,kunci" }
    );
  if (error) throw error;
}

export async function ambilAppData(sppgId: string, kunci: string) {
  if (!supabase) throw new Error("Supabase belum terhubung");
  const { data, error } = await supabase
    .from("app_data")
    .select("data")
    .eq("sppg_id", sppgId)
    .eq("kunci", kunci)
    .maybeSingle();
  if (error) throw error;
  return data?.data ?? null;
}