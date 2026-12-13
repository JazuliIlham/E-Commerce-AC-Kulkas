"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  Eye,
  MessageCircle,
  Printer,
  RefreshCw,
  X,
} from "lucide-react";
import {
  exportOrdersCsvAction,
  retryWhatsappNotificationAction,
  syncMidtransStatusAction,
  updateOrderStatusAction,
} from "@/actions/orders";
import {
  ALLOWED_STATUS_TRANSITIONS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/order-transitions";
import {
  formatDateIndo,
  formatDateTimeWib,
  formatRupiah,
} from "@/lib/utils";
import type {
  OrderStatus,
  OrderWithDetails,
  WhatsappLog,
} from "@/types/database.types";
import { Badge, Button, Input, Select, Textarea } from "@/components/ui/primitives";

export function AdminOrdersClient({
  orders,
  whatsappLogs,
  initialDateFilter = "",
}: {
  orders: OrderWithDetails[];
  whatsappLogs: WhatsappLog[];
  initialDateFilter?: string;
}) {
  const router = useRouter();
  const [dateFilter, setDateFilter] = useState(initialDateFilter);
  const [paymentFilter, setPaymentFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [syncingMidtrans, setSyncingMidtrans] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? null;

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (dateFilter && o.tanggal_kirim !== dateFilter) return false;
      if (paymentFilter && o.payment_status !== paymentFilter) return false;
      if (statusFilter && o.order_status !== statusFilter) return false;
      return true;
    });
  }, [orders, dateFilter, paymentFilter, statusFilter]);

  async function handleTransition(orderId: string, nextStatus: OrderStatus) {
    setActionError(null);
    if (nextStatus === "dibatalkan" && !cancelReason.trim()) {
      setActionError("Alasan pembatalan wajib diisi sebelum membatalkan pesanan.");
      return;
    }

    setUpdatingStatus(true);
    const res = await updateOrderStatusAction({
      orderId,
      nextStatus,
      reason: nextStatus === "dibatalkan" ? cancelReason : undefined,
    });
    setUpdatingStatus(false);

    if (!res.ok) {
      setActionError(res.error || "Gagal mengubah status pesanan.");
      return;
    }
    setCancelReason("");
    router.refresh();
  }

  async function handleSyncMidtrans(invoice: string) {
    setActionError(null);
    setActionMsg(null);
    setSyncingMidtrans(true);
    const res = await syncMidtransStatusAction(invoice);
    setSyncingMidtrans(false);
    if (!res.ok) {
      setActionError(res.error || "Gagal sinkron Midtrans.");
      return;
    }
    setActionMsg(res.message || "Status pembayaran berhasil disinkronkan.");
    router.refresh();
  }

  async function handleExportCsv() {
    const res = await exportOrdersCsvAction();
    if (!res.ok || !res.csv) return;
    const blob = new Blob([res.csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pesanan-jazuli-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleRetryWa(log: WhatsappLog) {
    await retryWhatsappNotificationAction({
      orderId: log.order_id,
      recipient: log.recipient,
      targetRole: log.target_role,
      message: log.message,
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F1E2E]">
            Manajemen Pesanan &amp; Jadwal Kirim
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Filter berdasarkan tanggal kirim untuk menyusun jadwal kurir dan teknisi harian.
          </p>
        </div>

        <Button variant="outline" onClick={handleExportCsv}>
          <Download className="h-4 w-4" />
          Ekspor CSV
        </Button>
      </div>

      {/* Filters (F-931) */}
      <div className="grid gap-3 rounded-2xl border border-[#DBE3EC] bg-white p-4 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Filter Tanggal Kirim
          </label>
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Status Pembayaran
          </label>
          <Select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
          >
            <option value="">Semua Pembayaran</option>
            <option value="pending">Menunggu Pembayaran</option>
            <option value="paid">Lunas</option>
            <option value="expired">Kedaluwarsa</option>
            <option value="cancelled">Dibatalkan</option>
          </Select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Status Pesanan
          </label>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Semua Status</option>
            <option value="menunggu_bayar">Menunggu Bayar</option>
            <option value="dibayar">Dibayar</option>
            <option value="diproses">Diproses</option>
            <option value="dikirim">Dikirim</option>
            <option value="selesai">Selesai</option>
            <option value="dibatalkan">Dibatalkan</option>
          </Select>
        </div>

        <div className="flex items-end">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setDateFilter("");
              setPaymentFilter("");
              setStatusFilter("");
            }}
          >
            Reset Filter
          </Button>
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#DBE3EC] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-[#F6F8FA] text-xs font-bold text-slate-600">
            <tr>
              <th className="px-4 py-3">Invoice</th>
              <th className="px-4 py-3">Pembeli &amp; Area</th>
              <th className="px-4 py-3">Jadwal Kirim</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Bayar</th>
              <th className="px-4 py-3">Status Kirim</th>
              <th className="px-4 py-3 text-right">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                  Tidak ada pesanan yang cocok dengan filter.
                </td>
              </tr>
            ) : (
              filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono-tech text-xs font-bold text-[#0F1E2E]">
                    {order.invoice}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-bold text-[#0F1E2E]">{order.nama}</p>
                    <p className="text-slate-500">{order.kecamatan}</p>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-[#0F1E2E]">
                    {formatDateIndo(order.tanggal_kirim)}
                  </td>
                  <td className="px-4 py-3 text-xs font-bold text-[#0F1E2E] tabular-nums">
                    {formatRupiah(order.total)}
                  </td>
                  <td className="px-4 py-3">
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
                  </td>
                  <td className="px-4 py-3">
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
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setActionError(null);
                        setActionMsg(null);
                        setCancelReason("");
                        setSelectedOrderId(order.id);
                      }}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Kelola
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* WhatsApp Notification Logs (F-1004) */}
      <section className="rounded-2xl border border-[#DBE3EC] bg-white p-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#0F1E2E]">
          <MessageCircle className="h-4 w-4 text-[#0E9F6E]" />
          Log Notifikasi WhatsApp (Fonnte)
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Kegagalan kirim tidak menghalangi pemrosesan pembayaran dan dapat dicoba ulang dari sini.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3">Waktu</th>
                <th className="py-2 pr-3">Target</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Ringkasan Pesan</th>
                <th className="py-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {whatsappLogs.slice(0, 10).map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-3 whitespace-nowrap text-slate-500">
                    {formatDateTimeWib(log.created_at)}
                  </td>
                  <td className="py-2.5 pr-3 font-medium">
                    {log.target_role === "admin" ? "Admin" : "Pembeli"} ({log.recipient})
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge tone={log.status === "sent" ? "green" : "red"}>
                      {log.status}
                    </Badge>
                  </td>
                  <td className="max-w-md truncate py-2.5 pr-3 text-slate-600">
                    {log.message}
                  </td>
                  <td className="py-2.5 text-right">
                    {log.status === "failed" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleRetryWa(log)}
                      >
                        <RefreshCw className="h-3 w-3" />
                        Coba Ulang
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Order Detail Modal (F-932, F-933, F-934) */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E2E]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="font-mono-tech text-lg font-extrabold text-[#0F1E2E]">
                  {selectedOrder.invoice}
                </p>
                <p className="text-xs text-slate-500">
                  Dibuat: {formatDateTimeWib(selectedOrder.created_at)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => window.print()}
                  className="print:hidden"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Cetak Nota
                </Button>
                <button
                  type="button"
                  onClick={() => setSelectedOrderId(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 print:hidden"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {actionMsg && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-[#0E9F6E]">
                {actionMsg}
              </div>
            )}

            {actionError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {actionError}
              </div>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-[#F6F8FA] p-4 text-xs">
                <p className="font-bold text-[#0F1E2E]">Data Pembeli &amp; Alamat</p>
                <p className="mt-1.5 font-semibold">{selectedOrder.nama}</p>
                <p className="text-slate-600">WA: {selectedOrder.whatsapp}</p>
                <p className="mt-1 text-slate-600">
                  {selectedOrder.alamat}, {selectedOrder.kecamatan}
                </p>
              </div>

              <div className="rounded-xl bg-[#F6F8FA] p-4 text-xs">
                <p className="font-bold text-[#0F1E2E]">
                  Jadwal &amp; Catatan Teknisi
                </p>
                <p className="mt-1.5 font-semibold text-[#0066CC]">
                  {formatDateIndo(selectedOrder.tanggal_kirim)}
                </p>
                <p className="mt-1 text-slate-600">
                  {selectedOrder.catatan_teknisi || "Tidak ada catatan instalasi."}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 p-4 text-xs">
              <p className="font-bold text-[#0F1E2E]">Item Pesanan</p>
              <ul className="mt-2 divide-y divide-slate-100">
                {selectedOrder.items.map((item) => (
                  <li key={item.id} className="flex justify-between py-2">
                    <span>
                      {item.nama_snapshot}{" "}
                      {item.addon_nama_snapshot
                        ? `+ ${item.addon_nama_snapshot}`
                        : "(Unit Only)"}{" "}
                      × {item.qty}
                    </span>
                    <span className="font-bold tabular-nums">
                      {formatRupiah(item.harga_snapshot * item.qty)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 border-t border-slate-200 pt-2 text-right text-slate-600 tabular-nums">
                Subtotal: {formatRupiah(selectedOrder.subtotal)}
                {(selectedOrder.discount_amount ?? 0) > 0 && (
                  <>
                    {" "}· Diskon ({selectedOrder.voucher_code}): -
                    {formatRupiah(selectedOrder.discount_amount ?? 0)}
                  </>
                )}{" "}
                · Ongkir: {formatRupiah(selectedOrder.ongkir)}
                <div className="mt-1 font-extrabold text-[#0F1E2E]">
                  Total: {formatRupiah(selectedOrder.total)}
                </div>
              </div>
            </div>

            {/* Allowed Status Transitions (F-933, F-934) */}
            <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50/50 p-4">
              <p className="text-xs font-bold text-[#0F1E2E]">
                Ubah Status Pesanan (Saat ini:{" "}
                {ORDER_STATUS_LABELS[selectedOrder.order_status]})
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {selectedOrder.payment_status === "pending" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={syncingMidtrans}
                    onClick={() => handleSyncMidtrans(selectedOrder.invoice)}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {syncingMidtrans ? "Menyinkronkan..." : "Sinkron Status Midtrans"}
                  </Button>
                )}
                {ALLOWED_STATUS_TRANSITIONS[selectedOrder.order_status]
                  .filter((s) => s !== "dibatalkan")
                  .map((nextStatus) => (
                    <Button
                      key={nextStatus}
                      size="sm"
                      disabled={updatingStatus}
                      onClick={() => handleTransition(selectedOrder.id, nextStatus)}
                    >
                      Tandai {ORDER_STATUS_LABELS[nextStatus]}
                    </Button>
                  ))}
              </div>

              {ALLOWED_STATUS_TRANSITIONS[selectedOrder.order_status].includes(
                "dibatalkan"
              ) && (
                <div className="mt-4 border-t border-blue-200/70 pt-3">
                  <label className="mb-1 block text-xs font-semibold text-red-700">
                    Pembatalan Manual (wajib isi alasan, stok otomatis dikembalikan)
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Textarea
                      rows={2}
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Contoh: Pembeli minta batal karena renovasi rumah ditunda"
                      className="text-xs"
                    />
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      disabled={updatingStatus}
                      onClick={() =>
                        handleTransition(selectedOrder.id, "dibatalkan")
                      }
                      className="shrink-0"
                    >
                      Batalkan Pesanan
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Audit Trail */}
            <div className="mt-5">
              <p className="text-xs font-bold text-[#0F1E2E]">
                Riwayat Status (Jejak Audit)
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                {selectedOrder.logs.map((log) => (
                  <li key={log.id} className="rounded-lg bg-[#F6F8FA] px-3 py-2">
                    <span className="font-bold text-[#0F1E2E]">{log.status}</span>{" "}
                    oleh <span className="font-medium">{log.oleh}</span> ·{" "}
                    {formatDateTimeWib(log.waktu)}
                    {log.alasan && (
                      <p className="mt-0.5 text-slate-500">{log.alasan}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
