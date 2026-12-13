import { cookies } from "next/headers";
import { verifySignedCustomerToken } from "@/lib/admin-token";
import { findCustomerLocalById } from "@/lib/data-repository";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient as createServerSupabase } from "@/lib/supabase/server";

export const CUSTOMER_SESSION_COOKIE = "jazuli_customer_session";

export interface CustomerSession {
  userId: string;
  email: string;
  name: string;
  whatsapp: string;
  defaultAlamat: string;
  defaultKecamatan: string;
}

export async function getCustomerSession(): Promise<CustomerSession | null> {
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    const token = cookieStore.get(CUSTOMER_SESSION_COOKIE)?.value;
    const verified = await verifySignedCustomerToken(token);
    if (!verified) return null;

    const record = findCustomerLocalById(verified.userId);
    return {
      userId: verified.userId,
      email: verified.email,
      name: record?.name || verified.name,
      whatsapp: record?.whatsapp || "",
      defaultAlamat: record?.defaultAlamat || "",
      defaultKecamatan: record?.defaultKecamatan || "",
    };
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, email, whatsapp, default_alamat, default_kecamatan")
    .eq("user_id", user.id)
    .maybeSingle();

  // Pastikan sesi yang dikembalikan untuk storefront bukan admin tanpa profil customer atau tetap tampilkan info dasar
  if (profile?.role === "admin") {
    return null;
  }

  return {
    userId: user.id,
    email: profile?.email || user.email || "",
    name: profile?.full_name || user.user_metadata?.full_name || "Pembeli",
    whatsapp: profile?.whatsapp || user.user_metadata?.whatsapp || "",
    defaultAlamat: profile?.default_alamat || "",
    defaultKecamatan: profile?.default_kecamatan || "",
  };
}
