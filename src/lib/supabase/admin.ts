import { createClient } from "@supabase/supabase-js";
import { getSupabaseServiceRoleKey, getSupabaseUrl } from "./config";

/**
 * Service Role client — HANYA digunakan di server (webhook pembayaran & sistem).
 * Melewati RLS secara terkontrol, jangan pernah diimpor di komponen klien.
 */
export function createAdminClient() {
  const url = getSupabaseUrl();
  const serviceKey = getSupabaseServiceRoleKey();

  if (!url || !serviceKey) {
    throw new Error("Supabase Service Role environment variables are not configured.");
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
