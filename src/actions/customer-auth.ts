"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSignedCustomerToken } from "@/lib/admin-token";
import {
  CUSTOMER_SESSION_COOKIE,
  getCustomerSession,
} from "@/lib/customer-auth";
import {
  authenticateCustomerLocal,
  registerCustomerLocal,
  updateCustomerProfile,
} from "@/lib/data-repository";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient as createServerSupabase } from "@/lib/supabase/server";
import { normalizeWhatsapp } from "@/lib/utils";

const registerSchema = z.object({
  name: z.string().trim().min(3, "Nama lengkap minimal 3 karakter").max(100),
  email: z.string().trim().email("Format email tidak valid"),
  whatsapp: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .refine(
      (v) => /^(\+62|62|0)8[1-9][0-9]{7,11}$/.test(v),
      "Nomor WhatsApp tidak valid (gunakan format 08... atau 628...)"
    ),
  password: z
    .string()
    .min(6, "Kata sandi minimal 6 karakter")
    .max(100),
});

const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
});

export async function customerRegisterAction(rawInput: {
  name: string;
  email: string;
  whatsapp: string;
  password: string;
}): Promise<{ ok: boolean; error?: string }> {
  const parsed = registerSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstErr = Object.values(parsed.error.flatten().fieldErrors)
      .flat()
      .find(Boolean);
    return { ok: false, error: firstErr || "Data pendaftaran tidak valid." };
  }

  const { name, email, whatsapp, password } = parsed.data;
  const normalizedWa = normalizeWhatsapp(whatsapp);
  const normalizedEmail = email.toLowerCase();

  if (!isSupabaseConfigured()) {
    try {
      const created = registerCustomerLocal({
        name,
        email: normalizedEmail,
        whatsapp: normalizedWa,
        password,
      });

      const token = await createSignedCustomerToken({
        userId: created.id,
        email: created.email,
        name: created.name,
      });

      const cookieStore = await cookies();
      cookieStore.set(CUSTOMER_SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        secure:
          process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ?? false,
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });

      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal mendaftarkan akun.",
      };
    }
  }

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      data: {
        full_name: name,
        whatsapp: normalizedWa,
      },
    },
  });

  if (error || !data.user) {
    return {
      ok: false,
      error: error?.message || "Gagal mendaftarkan akun.",
    };
  }

  return { ok: true };
}

export async function customerLoginAction(rawInput: {
  email: string;
  password: string;
  rememberMe?: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const parsed = loginSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstErr = Object.values(parsed.error.flatten().fieldErrors)
      .flat()
      .find(Boolean);
    return { ok: false, error: firstErr || "Email atau kata sandi tidak valid." };
  }

  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;
  const maxAge = rawInput.rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24;

  if (!isSupabaseConfigured()) {
    const customer = authenticateCustomerLocal({ email, password });
    if (!customer) {
      return { ok: false, error: "Email atau kata sandi salah." };
    }

    const token = await createSignedCustomerToken({
      userId: customer.id,
      email: customer.email,
      name: customer.name,
    });

    const cookieStore = await cookies();
    cookieStore.set(CUSTOMER_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure:
        process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ?? false,
      path: "/",
      maxAge,
    });

    return { ok: true };
  }

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return { ok: false, error: "Email atau kata sandi salah." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (profile?.role === "admin") {
    await supabase.auth.signOut();
    return {
      ok: false,
      error: "Akun admin silakan masuk melalui halaman login admin.",
    };
  }

  return { ok: true };
}

export async function customerLogoutAction() {
  if (!isSupabaseConfigured()) {
    const cookieStore = await cookies();
    cookieStore.delete(CUSTOMER_SESSION_COOKIE);
    redirect("/");
  }

  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/");
}

const profileSchema = z.object({
  name: z.string().trim().min(3, "Nama lengkap minimal 3 karakter").max(100),
  whatsapp: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .refine(
      (v) => /^(\+62|62|0)8[1-9][0-9]{7,11}$/.test(v),
      "Nomor WhatsApp tidak valid"
    ),
  defaultAlamat: z.string().trim().max(400).optional().default(""),
  defaultKecamatan: z.string().trim().max(80).optional().default(""),
});

export async function updateCustomerProfileAction(rawInput: {
  name: string;
  whatsapp: string;
  defaultAlamat: string;
  defaultKecamatan: string;
}): Promise<{ ok: boolean; error?: string }> {
  const session = await getCustomerSession();
  if (!session) {
    return { ok: false, error: "Sesi login pembeli tidak ditemukan." };
  }

  const parsed = profileSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstErr = Object.values(parsed.error.flatten().fieldErrors)
      .flat()
      .find(Boolean);
    return { ok: false, error: firstErr || "Data profil tidak valid." };
  }

  try {
    await updateCustomerProfile({
      userId: session.userId,
      name: parsed.data.name,
      whatsapp: normalizeWhatsapp(parsed.data.whatsapp),
      defaultAlamat: parsed.data.defaultAlamat,
      defaultKecamatan: parsed.data.defaultKecamatan,
    });
    revalidatePath("/akun/pesanan");
    revalidatePath("/checkout");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui profil.",
    };
  }
}
