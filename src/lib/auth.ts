import { cookies } from "next/headers";
import { verifySignedAdminToken } from "@/lib/admin-token";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient as createServerSupabase } from "@/lib/supabase/server";

export const DEMO_ADMIN_COOKIE = "jazuli_admin_session";

export interface AdminSession {
  userId: string;
  email: string;
  name: string;
  mode: "supabase" | "local";
}

export async function getAdminSession(): Promise<AdminSession | null> {
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    const token = cookieStore.get(DEMO_ADMIN_COOKIE)?.value;
    const verified = await verifySignedAdminToken(token);
    if (verified) {
      return {
        userId: "local-admin-1",
        email: verified.email,
        name: "Admin Toko",
        mode: "local",
      };
    }
    return null;
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, email")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profile || profile.role !== "admin") {
    return null;
  }

  return {
    userId: user.id,
    email: profile.email || user.email || "admin",
    name: profile.full_name || "Admin Toko",
    mode: "supabase",
  };
}

/**
 * Wajib dipanggil di setiap Server Action admin (F-803).
 */
export async function requireAdmin(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("Akses ditolak: sesi admin diperlukan.");
  }
  return session;
}
