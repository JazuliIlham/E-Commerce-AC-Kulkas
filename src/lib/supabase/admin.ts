import { createClient } from "@supabase/supabase-js";

/**
 * Service Role client — HANYA digunakan di server (webhook pembayaran & sistem).
 * Melewati RLS secara terkontrol, jangan pernah diimpor di komponen klien.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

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
