"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Box,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  MapPin,
  TicketPercent,
  Wrench,
} from "lucide-react";
import { STORE_CONFIG } from "@/config/store";
import { adminLogoutAction } from "@/actions/auth";
import { cn } from "@/lib/utils";
import type { AdminSession } from "@/lib/auth";

export function AdminShell({
  session,
  children,
}: {
  session: AdminSession;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const links = [
    { href: "/admin", label: "Ringkasan", icon: LayoutDashboard },
    { href: "/admin/orders", label: "Pesanan", icon: ClipboardList },
    { href: "/admin/products", label: "Produk", icon: Box },
    { href: "/admin/addons", label: "Jasa Pasang", icon: Wrench },
    { href: "/admin/promos", label: "Promo & Voucher", icon: TicketPercent },
    { href: "/admin/areas", label: "Area & Ongkir", icon: MapPin },
  ];

  return (
    <div className="min-h-screen bg-[#F6F8FA] lg:flex">
      {/* Sidebar */}
      <aside className="border-b border-[#DBE3EC] bg-[#0F1E2E] text-slate-200 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-4 lg:border-b lg:border-slate-800">
          <Link href="/admin" className="flex items-center gap-2.5">
            <img
              src="/images/logo-jazuli.png"
              alt={`Logo ${STORE_CONFIG.name}`}
              className="h-9 w-9 rounded-lg border border-slate-700 object-cover"
            />
            <div>
              <span className="block text-sm font-bold text-white">
                {STORE_CONFIG.name}
              </span>
              <span className="block text-[11px] text-slate-400">
                Admin Dashboard {session.mode === "local" ? "(Lokal)" : ""}
              </span>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800 lg:hidden"
          >
            Toko <ExternalLink className="h-3 w-3" />
          </Link>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:py-4">
          {links.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#0066CC] text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden border-t border-slate-800 p-4 lg:block">
          <p className="truncate text-xs font-semibold text-white">
            {session.name}
          </p>
          <p className="truncate text-[11px] text-slate-400">{session.email}</p>

          <div className="mt-3 flex items-center gap-2">
            <Link
              href="/"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Lihat Toko
            </Link>
            <form action={adminLogoutAction}>
              <button
                type="submit"
                className="flex items-center justify-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-950/50 cursor-pointer"
                title="Keluar"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
