"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  MapPin,
  Menu,
  MessageCircle,
  PackageSearch,
  Search,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { STORE_CONFIG } from "@/config/store";
import type { CustomerSession } from "@/lib/customer-auth";
import { buildWhatsappLink, cn } from "@/lib/utils";
import { useCartStore } from "@/store/useCartStore";

export function Navbar({ customer }: { customer: CustomerSession | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState("");
  const { totalItems, openCart } = useCartStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  const count = mounted ? totalItems() : 0;
  const waHref = buildWhatsappLink(
    `Halo ${STORE_CONFIG.name}, saya ingin konsultasi pilihan AC / Kulkas beserta jasa pasangnya.`
  );

  const secondaryLinks = [
    { href: "/products", label: "Semua Kategori", icon: LayoutGrid },
    { href: "/products?kategori=ac", label: "AC Split & Inverter" },
    { href: "/products?kategori=kulkas", label: "Kulkas 1–2 Pintu & Side-by-Side" },
    { href: "/products?pk=0.5%20PK", label: "AC 0.5 PK" },
    { href: "/products?pk=1%20PK", label: "AC 1 PK" },
    { href: "/order-status", label: "Lacak Invoice" },
  ];

  function handleHeaderSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = headerSearch.trim();
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
    setMobileMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 shadow-sm print:hidden">
      {/* Primary Brand Bar (Cobalt Cooling Blue — khas Jazuli Elektronik) */}
      <div className="bg-[#0056B3] text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <img
              src="/images/logo-jazuli.png"
              alt={`Logo ${STORE_CONFIG.name}`}
              className="h-10 w-10 rounded-xl border border-white/25 object-cover shadow-sm"
            />
            <div className="leading-tight">
              <span className="block text-sm font-extrabold tracking-tight text-white sm:text-base">
                {STORE_CONFIG.name}
              </span>
              <span className="hidden text-[10px] font-medium text-blue-100 sm:block">
                AC &amp; Kulkas Resmi · Surabaya &amp; Sidoarjo
              </span>
            </div>
          </Link>

          {/* Pill Search Bar */}
          <form
            onSubmit={handleHeaderSearch}
            className="relative hidden max-w-xl flex-1 md:block"
          >
            <input
              type="search"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Cari merek, PK AC (mis. 0.5 PK), atau kapasitas kulkas..."
              aria-label="Cari produk di katalog"
              className="h-10 w-full rounded-full border-0 bg-white pl-4 pr-12 text-xs text-[#0F1E2E] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
            />
            <button
              type="submit"
              aria-label="Cari produk"
              className="absolute right-1 top-1 flex h-8 w-9 items-center justify-center rounded-full bg-[#0F1E2E] text-white transition-colors hover:bg-[#1E3348] cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {/* Compact Header Action Tiles */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <Link
              href="/#cek-area"
              className="hidden items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left text-[11px] font-medium text-blue-50 hover:bg-white/10 lg:flex"
            >
              <MapPin className="h-4 w-4 shrink-0 text-[#7DD3FC]" />
              <span className="leading-tight">
                Jangkauan
                <br />
                <strong className="text-white">Sby &amp; Sda</strong>
              </span>
            </Link>

            <Link
              href="/order-status"
              className="hidden items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left text-[11px] font-medium text-blue-50 hover:bg-white/10 sm:flex"
            >
              <PackageSearch className="h-4 w-4 shrink-0 text-[#7DD3FC]" />
              <span className="leading-tight">
                Cek Status
                <br />
                <strong className="text-white">Invoice</strong>
              </span>
            </Link>

            <button
              type="button"
              onClick={openCart}
              className="relative flex items-center gap-2 rounded-xl bg-[#0F1E2E] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E3348] cursor-pointer"
              aria-label="Buka keranjang belanja"
            >
              <ShoppingCart className="h-4 w-4 text-[#38BDF8]" />
              <span className="hidden sm:inline leading-tight text-left">
                Keranjang
              </span>
              {count > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0E9F6E] px-1.5 text-[11px] font-bold text-white tabular-nums">
                  {count}
                </span>
              )}
            </button>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-full bg-[#0E9F6E] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#098259] lg:inline-flex"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Bantuan</span>
            </a>

            {customer ? (
              <Link
                href="/akun/pesanan"
                className="hidden items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-white/20 sm:inline-flex"
              >
                <User className="h-3.5 w-3.5 text-[#7DD3FC]" />
                <span className="max-w-[110px] truncate">{customer.name}</span>
              </Link>
            ) : (
              <Link
                href="/masuk"
                className="hidden items-center gap-1.5 rounded-full border border-white/35 bg-white px-3.5 py-2 text-xs font-bold text-[#0056B3] transition-colors hover:bg-blue-50 sm:inline-flex"
              >
                <User className="h-3.5 w-3.5" />
                <span>Masuk / Daftar</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 text-white md:hidden"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Secondary Clean White Navigation Strip */}
      <div className="hidden border-b border-[#DBE3EC] bg-white md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-8">
          <nav
            className="flex items-center gap-5 overflow-x-auto"
            aria-label="Navigasi Kategori"
          >
            {secondaryLinks.map((link) => {
              const Icon = link.icon;
              const active =
                link.href === "/products"
                  ? pathname === "/products"
                  : pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "text-[#0066CC]"
                      : "text-[#0F1E2E] hover:text-[#0066CC]"
                  )}
                >
                  {Icon && <Icon className="h-3.5 w-3.5 text-[#0066CC]" />}
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0E9F6E]">
              Cut-off Jadwal Besok: 15.00 WIB
            </span>
          </div>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <form onSubmit={handleHeaderSearch} className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Cari produk atau merek..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-[#F6F8FA] pl-9 pr-3 text-xs"
            />
          </form>

          <div className="flex flex-col gap-1">
            {secondaryLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#0F1E2E] hover:bg-slate-100"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 flex items-center gap-2 border-t border-slate-100 pt-2">
              {customer ? (
                <Link
                  href="/akun/pesanan"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#0056B3] bg-blue-50 py-2.5 text-xs font-bold text-[#0056B3]"
                >
                  <User className="h-4 w-4" />
                  Pesanan Saya ({customer.name.split(" ")[0]})
                </Link>
              ) : (
                <Link
                  href="/masuk"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#0056B3] bg-blue-50 py-2.5 text-xs font-bold text-[#0056B3]"
                >
                  <User className="h-4 w-4" />
                  Masuk / Daftar
                </Link>
              )}
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0E9F6E] py-2.5 text-xs font-semibold text-white"
              >
                <MessageCircle className="h-4 w-4" />
                Chat WA
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
