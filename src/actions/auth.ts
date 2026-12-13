"use server";

import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSignedAdminToken } from "@/lib/admin-token";
import { DEMO_ADMIN_COOKIE } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient as createServerSupabase } from "@/lib/supabase/server";

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function adminLoginAction(params: {
  email: string;
  password: string;
  rememberMe?: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const email = params.email.trim().toLowerCase();
  const password = params.password;
  const maxAge = params.rememberMe ? 60 * 60 * 24 * 14 : 60 * 60 * 12;

  if (!email || !password) {
    return { ok: false, error: "Email dan kata sandi wajib diisi." };
  }

  if (!isSupabaseConfigured()) {
    const expectedEmail = (process.env.LOCAL_ADMIN_EMAIL || "").trim().toLowerCase();
    const expectedPassword = process.env.LOCAL_ADMIN_PASSWORD || "";

    if (!expectedEmail || !expectedPassword) {
      return {
        ok: false,
        error: "Konfigurasi akun admin lokal belum diatur oleh pemilik toko.",
      };
    }

    if (
      safeCompare(email, expectedEmail) &&
      safeCompare(password, expectedPassword)
    ) {
      const signedToken = await createSignedAdminToken(expectedEmail);
      const cookieStore = await cookies();
      cookieStore.set(DEMO_ADMIN_COOKIE, signedToken, {
        httpOnly: true,
        sameSite: "lax",
        secure:
          process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ?? false,
        path: "/",
        maxAge,
      });
      return { ok: true };
    }

    return {
      ok: false,
      error: "Email atau kata sandi admin salah.",
    };
  }

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return {
      ok: false,
      error: "Email atau kata sandi salah.",
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (!profile || profile.role !== "admin") {
    await supabase.auth.signOut();
    return {
      ok: false,
      error: "Akun ini tidak memiliki peran admin toko.",
    };
  }

  return { ok: true };
}

export async function adminLogoutAction() {
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    cookieStore.delete(DEMO_ADMIN_COOKIE);
    redirect("/login");
  }

  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/login");
}
