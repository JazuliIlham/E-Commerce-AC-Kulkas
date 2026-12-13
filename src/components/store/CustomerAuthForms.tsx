"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { STORE_CONFIG } from "@/config/store";
import { adminLoginAction } from "@/actions/auth";
import {
  customerLoginAction,
  customerRegisterAction,
} from "@/actions/customer-auth";
import { buildWhatsappLink, cn } from "@/lib/utils";
import { Button, Input } from "@/components/ui/primitives";

export function CustomerLoginForm({
  redirectTo = "/akun/pesanan",
  defaultTab = "customer",
}: {
  redirectTo?: string;
  defaultTab?: "customer" | "admin";
}) {
  const router = useRouter();
  const [roleTab, setRoleTab] = useState<"customer" | "admin">(defaultTab);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showForgotInfo, setShowForgotInfo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isCustomer = roleTab === "customer";
  const forgotWaHref = buildWhatsappLink(
    `Halo ${STORE_CONFIG.name}, saya lupa kata sandi akun pembeli saya (${email || "belum diisi"}).`
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (isCustomer) {
      const res = await customerLoginAction({ email, password, rememberMe });
      if (!res.ok) {
        setError(res.error || "Email atau kata sandi pembeli salah.");
        setLoading(false);
        return;
      }
      router.push(redirectTo);
      router.refresh();
      return;
    }

    const res = await adminLoginAction({ email, password, rememberMe });
    if (!res.ok) {
      setError(res.error || "Email atau kata sandi admin salah.");
      setLoading(false);
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="w-full max-w-[430px]">
      <div className="rounded-3xl border border-[#DBE3EC] bg-white p-6 shadow-sm sm:p-8">
        {/* Two-Tab Role Switcher (Pembeli | Admin) */}
        <div
          role="tablist"
          aria-label="Pilih jenis akun masuk"
          className="grid grid-cols-2 gap-2 rounded-2xl bg-[#F3F6FA] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isCustomer}
            onClick={() => {
              setRoleTab("customer");
              setError(null);
              setShowForgotInfo(false);
            }}
            className={cn(
              "h-10 rounded-xl text-sm font-bold transition-all cursor-pointer",
              isCustomer
                ? "bg-[#2563EB] text-white shadow-sm"
                : "text-slate-600 hover:text-[#0F1E2E]"
            )}
          >
            Pembeli
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isCustomer}
            onClick={() => {
              setRoleTab("admin");
              setError(null);
              setShowForgotInfo(false);
            }}
            className={cn(
              "h-10 rounded-xl text-sm font-bold transition-all cursor-pointer",
              !isCustomer
                ? "bg-[#2563EB] text-white shadow-sm"
                : "text-slate-600 hover:text-[#0F1E2E]"
            )}
          >
            Admin
          </button>
        </div>

        <div className="mt-6">
          <h1 className="text-xl font-extrabold tracking-tight text-[#0F1E2E]">
            {isCustomer ? "Masuk sebagai Pembeli" : "Masuk sebagai Admin"}
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            {isCustomer
              ? "Pantau riwayat pesanan, jadwal teknisi, dan simpan alamat kirim."
              : `Khusus pengelola dan staf resmi ${STORE_CONFIG.name}.`}
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Email
            </label>
            <Input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={isCustomer ? "nama@email.com" : "Email admin toko"}
              className="h-11 rounded-xl border-slate-200 bg-[#F8FAFC] focus:bg-white"
              required
              autoComplete="email"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Password
            </label>
            <Input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-11 rounded-xl border-slate-200 bg-[#F8FAFC] focus:bg-white"
              required
              autoComplete="current-password"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-[#2563EB]"
            />
            <span>Ingat saya di perangkat ini</span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="flex h-11 w-full items-center justify-center rounded-xl bg-[#2563EB] text-sm font-bold text-white transition-colors hover:bg-[#1D4ED8] disabled:bg-slate-300 cursor-pointer"
          >
            {loading ? "Memproses..." : "Masuk"}
          </button>
        </form>

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => setShowForgotInfo((v) => !v)}
            className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
          >
            Lupa password?
          </button>

          {showForgotInfo && (
            <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-left text-[11px] leading-relaxed text-slate-700">
              {isCustomer ? (
                <>
                  Hubungi admin toko melalui{" "}
                  <a
                    href={forgotWaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#0E9F6E] underline"
                  >
                    WhatsApp Resmi Toko
                  </a>{" "}
                  untuk bantuan reset akun, atau lanjutkan belanja lewat{" "}
                  <Link href="/products" className="font-bold text-[#2563EB] underline">
                    Guest Checkout
                  </Link>
                  .
                </>
              ) : (
                <>
                  Reset kata sandi admin dilakukan langsung oleh pemilik toko melalui konfigurasi server (<code className="font-mono-tech">.env.local</code>) atau dashboard Supabase Auth.
                </>
              )}
            </div>
          )}
        </div>

        {isCustomer && (
          <div className="mt-5 space-y-1.5 border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
            <p>
              Belum punya akun pembeli?{" "}
              <Link
                href="/daftar"
                className="font-bold text-[#2563EB] hover:underline"
              >
                Daftar di sini
              </Link>
            </p>
            <p className="text-[11px] text-slate-500">
              Atau{" "}
              <Link href="/products" className="font-semibold text-[#0E9F6E] hover:underline">
                belanja langsung tanpa akun
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function CustomerRegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await customerRegisterAction({
      name,
      email,
      whatsapp,
      password,
    });
    if (!res.ok) {
      setError(res.error || "Gagal mendaftar.");
      setLoading(false);
      return;
    }
    router.push("/akun/pesanan");
    router.refresh();
  }

  return (
    <div className="w-full max-w-[430px]">
      <div className="rounded-3xl border border-[#DBE3EC] bg-white p-6 shadow-sm sm:p-8">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#0F1E2E]">
            Daftar Akun Pembeli
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Gratis · Simpan alamat kirim &amp; lihat semua riwayat invoice
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="reg-name"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Nama Lengkap *
            </label>
            <Input
              id="reg-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Rina Kusuma"
              className="bg-[#F8FAFC] focus:bg-white"
              required
            />
          </div>

          <div>
            <label
              htmlFor="reg-wa"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Nomor WhatsApp Aktif *
            </label>
            <Input
              id="reg-wa"
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="081234567890"
              className="bg-[#F8FAFC] focus:bg-white"
              required
            />
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Email *
            </label>
            <Input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="bg-[#F8FAFC] focus:bg-white"
              required
              autoComplete="email"
            />
          </div>

          <div>
            <label
              htmlFor="reg-password"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Password (min. 6 karakter) *
            </label>
            <Input
              id="reg-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="bg-[#F8FAFC] focus:bg-white"
              minLength={6}
              required
              autoComplete="new-password"
            />
          </div>

          <Button type="submit" size="lg" disabled={loading} className="w-full bg-[#2563EB] hover:bg-[#1D4ED8]">
            <UserPlus className="h-4 w-4" />
            {loading ? "Mendaftarkan..." : "Buat Akun Pembeli"}
          </Button>
        </form>

        <div className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-600">
          Sudah punya akun?{" "}
          <Link
            href="/masuk"
            className="font-bold text-[#2563EB] hover:underline"
          >
            Masuk di sini
          </Link>
        </div>
      </div>
    </div>
  );
}
