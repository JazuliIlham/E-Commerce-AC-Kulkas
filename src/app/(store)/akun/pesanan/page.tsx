import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut, Package, ShoppingBag, Truck, User } from "lucide-react";
import { customerLogoutAction } from "@/actions/customer-auth";
import { getCustomerSession } from "@/lib/customer-auth";
import { getOrdersByCustomer, getServiceAreas } from "@/lib/data-repository";
import { CustomerProfileEditor } from "@/components/store/CustomerProfileEditor";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/order-transitions";
import { formatDateIndo, formatRupiah } from "@/lib/utils";
import { Badge, Button } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Pesanan Saya",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CustomerOrdersPage() {
  const session = await getCustomerSession();
  if (!session) {
    redirect("/masuk?redirect=/akun/pesanan");
  }

  const [orders, serviceAreas] = await Promise.all([
    getOrdersByCustomer(session.userId),
    getServiceAreas(false),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Account Summary Header */}
      <div className="rounded-2xl border border-[#DBE3EC] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#0056B3]">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#0F1E2E]">
                Halo, {session.name}
              </h1>
              <p className="text-xs text-slate-500">
                {session.email}
                {session.whatsapp ? ` · ${session.whatsapp}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link href="/products">
              <Button size="sm" variant="outline">
                Belanja Lagi
              </Button>
            </Link>
            <form action={customerLogoutAction}>
              <Button type="submit" size="sm" variant="ghost">
                <LogOut className="h-4 w-4" />
                Keluar
              </Button>
            </form>
          </div>
        </div>

        <CustomerProfileEditor session={session} serviceAreas={serviceAreas} />
      </div>

      {/* Orders List */}
      <section className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#0F1E2E]">
            <Package className="h-5 w-5 text-[#0056B3]" />
            Riwayat Pesanan Saya ({orders.length})
          </h2>
          <Link
            href="/order-status"
            className="text-xs font-semibold text-[#0056B3] hover:underline"
          >
            Cek Invoice Tamu Lain
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-slate-400" />
            <p className="mt-3 text-base font-bold text-[#0F1E2E]">
              Belum ada pesanan di akun ini
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Pesanan baru yang Anda buat saat masuk dengan akun ini otomatis tampil di sini.
            </p>
            <Link href="/products" className="mt-4 inline-block">
              <Button size="sm">Jelajahi Produk AC &amp; Kulkas</Button>
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {orders.map((order) => (
              <article
                key={order.id}
                className="rounded-2xl border border-[#DBE3EC] bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <p className="font-mono-tech text-sm font-extrabold text-[#0F1E2E]">
                      {order.invoice}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <Truck className="h-3.5 w-3.5 text-[#0056B3]" />
                      Jadwal kirim: {formatDateIndo(order.tanggal_kirim)} ({order.kecamatan})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      tone={
                        order.payment_status === "paid"
                          ? "green"
                          : order.payment_status === "pending"
                            ? "amber"
                            : "red"
                      }
                    >
                      {PAYMENT_STATUS_LABELS[order.payment_status]}
                    </Badge>
                    <Badge
                      tone={
                        order.order_status === "selesai"
                          ? "green"
                          : order.order_status === "dibatalkan"
                            ? "red"
                            : "blue"
                      }
                    >
                      {ORDER_STATUS_LABELS[order.order_status]}
                    </Badge>
                  </div>
                </div>

                <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-2">
                      <span>
                        {item.nama_snapshot}
                        {item.addon_nama_snapshot
                          ? ` + ${item.addon_nama_snapshot}`
                          : " (Unit Only)"}{" "}
                        × {item.qty}
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatRupiah(item.harga_snapshot * item.qty)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <p className="text-sm font-extrabold text-[#0F1E2E] tabular-nums">
                    Total: {formatRupiah(order.total)}
                  </p>
                  <Link href={`/order-status/${order.invoice}`}>
                    <Button size="sm" variant="outline">
                      {order.order_status === "menunggu_bayar"
                        ? "Bayar / Lihat Detail"
                        : "Lacak & Lihat Detail"}
                    </Button>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
