import React from "react";
import Link from "next/link";
import { AlertTriangle, Banknote, CalendarCheck, Package } from "lucide-react";
import { STORE_CONFIG } from "@/config/store";
import { getAllOrdersAdmin, getProducts } from "@/lib/data-repository";
import { ORDER_STATUS_LABELS } from "@/lib/order-transitions";
import { getWibClock } from "@/lib/shipping";
import { formatDateIndo, formatRupiah } from "@/lib/utils";
import { Badge } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [orders, products] = await Promise.all([
    getAllOrdersAdmin(),
    getProducts({ includeInactive: true }),
  ]);

  const now = new Date();
  const wibToday = getWibClock(now);
  const paidOrders = orders.filter((o) => o.payment_status === "paid");

  const startOfTodayMs = new Date(`${wibToday.dateStr}T00:00:00+07:00`).getTime();
  const sevenDaysAgoMs = startOfTodayMs - 6 * 86400_000;
  const monthPrefix = wibToday.dateStr.slice(0, 7); // YYYY-MM

  const omzetHariIni = paidOrders
    .filter((o) => {
      const refTime = new Date(o.paid_at || o.created_at).getTime();
      return refTime >= startOfTodayMs;
    })
    .reduce((sum, o) => sum + o.total, 0);

  const omzetMingguIni = paidOrders
    .filter((o) => {
      const refTime = new Date(o.paid_at || o.created_at).getTime();
      return refTime >= sevenDaysAgoMs;
    })
    .reduce((sum, o) => sum + o.total, 0);

  const omzetBulanIni = paidOrders
    .filter((o) => (o.paid_at || o.created_at).startsWith(monthPrefix))
    .reduce((sum, o) => sum + o.total, 0);

  const todayDeliveries = orders.filter(
    (o) =>
      o.tanggal_kirim === wibToday.dateStr &&
      o.order_status !== "dibatalkan"
  );

  const lowStockProducts = products.filter(
    (p) => p.aktif && p.stok <= STORE_CONFIG.lowStockThreshold
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F1E2E]">
            Ringkasan Operasional
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pantau omzet terbayar, jadwal kurir/teknisi hari ini ({formatDateIndo(wibToday.dateStr)}), dan stok menipis.
          </p>
        </div>
        <Link
          href="/admin/orders"
          className="rounded-xl bg-[#0066CC] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0052A3]"
        >
          Kelola Semua Pesanan
        </Link>
      </div>

      {/* Revenue Cards (F-901) */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#DBE3EC] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Omzet Hari Ini (Terbayar)</span>
            <Banknote className="h-4 w-4 text-[#0E9F6E]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F1E2E] tabular-nums">
            {formatRupiah(omzetHariIni)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#DBE3EC] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Omzet 7 Hari Terakhir</span>
            <Banknote className="h-4 w-4 text-[#0066CC]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F1E2E] tabular-nums">
            {formatRupiah(omzetMingguIni)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#DBE3EC] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Omzet Bulan Ini</span>
            <Banknote className="h-4 w-4 text-[#0F1E2E]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F1E2E] tabular-nums">
            {formatRupiah(omzetBulanIni)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Scheduled Deliveries Today (F-902) */}
        <section className="rounded-2xl border border-[#DBE3EC] bg-white p-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0F1E2E]">
              <CalendarCheck className="h-4 w-4 text-[#0066CC]" />
              Jadwal Kirim &amp; Pasang Hari Ini ({todayDeliveries.length})
            </h2>
            <Link
              href={`/admin/orders?tanggal=${wibToday.dateStr}`}
              className="text-xs font-semibold text-[#0066CC] hover:underline"
            >
              Filter di Pesanan
            </Link>
          </div>

          {todayDeliveries.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Belum ada pengiriman terjadwal untuk hari ini.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {todayDeliveries.map((order) => (
                <li key={order.id} className="py-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono-tech font-bold text-[#0F1E2E]">
                        {order.invoice}
                      </span>{" "}
                      · <span className="font-semibold">{order.nama}</span> ({order.kecamatan})
                    </div>
                    <Badge tone="blue">
                      {ORDER_STATUS_LABELS[order.order_status]}
                    </Badge>
                  </div>
                  <p className="mt-1 text-slate-600">
                    {order.items
                      .map(
                        (i) =>
                          `${i.nama_snapshot}${i.addon_nama_snapshot ? ` + ${i.addon_nama_snapshot}` : ""} (x${i.qty})`
                      )
                      .join(", ")}
                  </p>
                  {order.catatan_teknisi && (
                    <p className="mt-1 rounded-lg bg-amber-50 px-2.5 py-1 text-amber-900">
                      Catatan teknisi: {order.catatan_teknisi}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Low Stock Alert (F-903) */}
        <section className="rounded-2xl border border-[#DBE3EC] bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0F1E2E]">
              <AlertTriangle className="h-4 w-4 text-[#D97706]" />
              Peringatan Stok Menipis ({lowStockProducts.length})
            </h2>
            <Link
              href="/admin/products"
              className="text-xs font-semibold text-[#0066CC] hover:underline"
            >
              Update Stok
            </Link>
          </div>

          {lowStockProducts.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Semua produk aktif memiliki stok aman (&gt; {STORE_CONFIG.lowStockThreshold} unit).
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {lowStockProducts.map((prod) => (
                <li
                  key={prod.id}
                  className="flex items-center justify-between gap-3 py-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Package className="h-4 w-4 shrink-0 text-slate-400" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#0F1E2E]">
                        {prod.nama}
                      </p>
                      <p className="text-slate-500">{prod.merek}</p>
                    </div>
                  </div>
                  <Badge tone={prod.stok === 0 ? "red" : "amber"}>
                    Sisa {prod.stok}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
