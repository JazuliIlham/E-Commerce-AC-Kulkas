import React from "react";
import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { STORE_CONFIG } from "@/config/store";
import { buildWhatsappLink } from "@/lib/utils";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const waHref = buildWhatsappLink(
    `Halo ${STORE_CONFIG.name}, saya butuh bantuan saat masuk atau daftar akun.`
  );

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F8FA] px-4 py-10">
      <Link
        href="/"
        className="mb-5 inline-flex items-center gap-2.5 transition-opacity hover:opacity-85"
      >
        <img
          src="/images/logo-jazuli.png"
          alt={`Logo ${STORE_CONFIG.name}`}
          className="h-9 w-9 rounded-xl border border-slate-200 object-cover shadow-sm"
        />
        <span className="text-base font-extrabold tracking-tight text-[#0F1E2E]">
          {STORE_CONFIG.name}
        </span>
      </Link>

      {children}

      <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-slate-500">
        <Link
          href="/"
          className="inline-flex items-center gap-1 hover:text-[#0056B3]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Toko
        </Link>
        <span aria-hidden="true" className="text-slate-300">
          |
        </span>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[#0E9F6E] hover:underline"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          Butuh Bantuan (WA)
        </a>
      </div>
    </div>
  );
}
