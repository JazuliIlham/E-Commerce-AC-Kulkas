"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  MessageCircle,
  Printer,
  Truck,
  XCircle,
} from "lucide-react";
import { STORE_CONFIG } from "@/config/store";
import { simulateDemoPaymentAction } from "@/actions/checkout";
import {
  ORDER_STATUS_LABELS,
  ORDER_TIMELINE_STEPS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/order-transitions";
import {
  buildWhatsappLink,
  cn,
  formatDateIndo,
  formatDateTimeWib,
  formatRupiah,
} from "@/lib/utils";
import type { PublicOrderSummary } from "@/types/database.types";
import { Badge, Button } from "@/components/ui/primitives";

export function OrderStatusClient({
  order,
  isMidtransLive,
  midtransClientKey,
  midtransSnapUrl,
}: {
  order: PublicOrderSummary;
  isMidtransLive: boolean;
  midtransClientKey: string;
  midtransSnapUrl: string;
}) {
  const router = useRouter();
  const [demoChannel, setDemoChannel] = useState<
    "QRIS" | "VA BCA" | "Kartu Kredit Cicilan" | "PayLater"
  >("QRIS");
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const isExpired =
    order.payment_status === "expired" ||
    (order.payment_status === "pending" &&
      new Date(order.expires_at).getTime() < Date.now());
  const canContinuePayment =
    order.order_status === "menunggu_bayar" &&
    order.payment_status === "pending" &&
    !isExpired;

  const currentStepIdx = ORDER_TIMELINE_STEPS.findIndex(
    (s) => s.key === order.order_status
  );

  const waHref = buildWhatsappLink(
    `Halo ${STORE_CONFIG.name}, saya ingin menanyakan status pesanan dengan nomor invoice: ${order.invoice}`
  );

  async function handleDemoPay() {
    setPayError(null);
    setPaying(true);
    const res = await simulateDemoPaymentAction(order.invoice, demoChannel);
    if (!res.ok) {
      setPayError(res.error || "Gagal simulasi pembayaran.");
      setPaying(false);
      return;
    }
    setPaying(false);
    router.refresh();
  }

  function handleLiveSnapPay() {
    if (order.snap_token && typeof window !== "undefined" && window.snap) {
      window.snap.pay(order.snap_token, {
        onSuccess: () => router.refresh(),
        onPending: () => router.refresh(),
        onError: () => router.refresh(),
      });
    } else if (order.snap_redirect_url) {
      window.open(order.snap_redirect_url, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {isMidtransLive && midtransClientKey && (
        <Script
          src={midtransSnapUrl}
          data-client-key={midtransClientKey}
          strategy="afterInteractive"
        />
      )}

      <div className="rounded-2xl border border-[#DBE3EC] bg-white p-6 print:border-0 print:p-0">
        {/* Print-only Store Header */}
        <div className="hidden border-b border-slate-300 pb-4 mb-5 print:flex print:items-center print:justify-between">
          <div>
            <p className="text-lg font-extrabold text-[#0F1E2E]">
              {STORE_CONFIG.name}
            </p>
            <p className="text-xs text-slate-600">{STORE_CONFIG.address}</p>
            <p className="text-xs text-slate-600">
              WA: {STORE_CONFIG.whatsappDisplay} · {STORE_CONFIG.email}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold uppercase text-slate-500">
              Nota Pesanan
            </p>
            <p className="font-mono-tech text-sm font-bold text-[#0F1E2E]">
              {order.invoice}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <p className="text-xs font-medium text-slate-500">Nomor Invoice</p>
            <h1 className="font-mono-tech mt-0.5 text-xl font-bold text-[#0F1E2E] sm:text-2xl">
              {order.invoice}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Penerima: {order.nama_tersamarkan} · Area {order.kecamatan}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => window.print()}
              className="print:hidden"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak Nota / PDF
            </Button>
            <Badge
              tone={
                order.payment_status === "paid"
                  ? "green"
                  : order.payment_status === "pending"
                    ? "amber"
                    : "red"
              }
            >
              Bayar: {PAYMENT_STATUS_LABELS[order.payment_status]}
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
              Status: {ORDER_STATUS_LABELS[order.order_status]}
            </Badge>
          </div>
        </div>

        {/* Continue Payment Panel (F-705) */}
        {canContinuePayment && (
          <div className="mt-5 rounded-2xl border border-blue-200 bg-blue-50/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-[#0F1E2E]">
                  <CreditCard className="h-4 w-4 text-[#0066CC]" />
                  Selesaikan Pembayaran Sebelum {formatDateTimeWib(order.expires_at)}
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Stok unit Anda sedang dicadangkan. Total tagihan:{" "}
                  <strong className="text-[#0F1E2E] tabular-nums">
                    {formatRupiah(order.total)}
                  </strong>
                </p>
              </div>

              {isMidtransLive && (
                <Button onClick={handleLiveSnapPay} size="md">
                  Lanjutkan Pembayaran Midtrans
                </Button>
              )}
            </div>

            {!isMidtransLive && (
              <div className="mt-4 border-t border-blue-200/70 pt-4">
                <p className="text-xs font-semibold text-[#0F1E2E]">
                  Mode Demo Midtrans Snap (pilih saluran pembayaran simulasi):
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(
                    ["QRIS", "VA BCA", "Kartu Kredit Cicilan", "PayLater"] as const
                  ).map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setDemoChannel(ch)}
                      className={cn(
                        "rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer",
                        demoChannel === ch
                          ? "border-[#0066CC] bg-[#0066CC] text-white"
                          : "border-slate-300 bg-white text-slate-700"
                      )}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
                {payError && (
                  <p className="mt-2 text-xs text-red-700">{payError}</p>
                )}
                <Button
                  onClick={handleDemoPay}
                  disabled={paying}
                  variant="success"
                  className="mt-3"
                >
                  {paying
                    ? "Memverifikasi Pembayaran..."
                    : `Simulasikan Bayar Lunas (${demoChannel})`}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Timeline Status (F-702) */}
        <div className="mt-6">
          <h2 className="text-sm font-bold text-[#0F1E2E]">
            Linimasa Pesanan
          </h2>

          {order.order_status === "dibatalkan" ? (
            <div className="mt-3 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="font-bold">Pesanan Dibatalkan</p>
                <p className="mt-0.5 text-xs">
                  {order.logs[order.logs.length - 1]?.alasan ||
                    "Pesanan telah dibatalkan atau pembayaran kedaluwarsa."}
                </p>
              </div>
            </div>
          ) : (
            <ol className="mt-4 grid gap-3 sm:grid-cols-5">
              {ORDER_TIMELINE_STEPS.map((step, idx) => {
                const reached = currentStepIdx >= idx;
                const isCurrent = currentStepIdx === idx;
                return (
                  <li
                    key={step.key}
                    className={cn(
                      "rounded-xl border p-3 transition-colors",
                      isCurrent
                        ? "border-[#0066CC] bg-blue-50/60"
                        : reached
                          ? "border-emerald-200 bg-emerald-50/50"
                          : "border-slate-200 bg-[#F6F8FA] opacity-65"
                    )}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      {reached ? (
                        <CheckCircle2 className="h-4 w-4 text-[#0E9F6E]" />
                      ) : (
                        <Clock className="h-4 w-4 text-slate-400" />
                      )}
                      <span className="text-[#0F1E2E]">{step.label}</span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-600">
                      {step.description}
                    </p>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {/* Shipping & Items Summary (F-701, Privacy-safe) */}
        <div className="mt-6 grid gap-6 border-t border-slate-200 pt-6 md:grid-cols-2">
          <div>
            <h2 className="text-sm font-bold text-[#0F1E2E]">
              Detail Pengiriman Terjadwal
            </h2>
            <div className="mt-3 space-y-2 rounded-xl bg-[#F6F8FA] p-4 text-xs">
              <p className="flex items-center gap-2 font-semibold text-[#0F1E2E]">
                <Truck className="h-4 w-4 text-[#0066CC]" />
                {formatDateIndo(order.tanggal_kirim)}
              </p>
              <p className="text-slate-600">
                Kecamatan tujuan: <strong className="text-[#0F1E2E]">{order.kecamatan}</strong>
              </p>
              <p className="text-slate-500">
                Alamat lengkap &amp; nomor kontak disamarkan untuk menjaga privasi pembeli.
              </p>
              {order.catatan_teknisi && (
                <p className="border-t border-slate-200 pt-2 text-slate-600">
                  Catatan instalasi: {order.catatan_teknisi}
                </p>
              )}
            </div>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-semibold text-[#0E9F6E] hover:bg-emerald-100 print:hidden"
            >
              <MessageCircle className="h-4 w-4" />
              Hubungi Toko via WhatsApp (Invoice Terisi Otomatis)
            </a>
          </div>

          <div>
            <h2 className="text-sm font-bold text-[#0F1E2E]">
              Ringkasan Item &amp; Biaya
            </h2>
            <ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white px-4">
              {order.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3 py-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#0F1E2E]">
                      {item.nama_snapshot}
                    </p>
                    <p className="mt-0.5 text-slate-500">
                      {item.addon_nama_snapshot
                        ? `+ ${item.addon_nama_snapshot}`
                        : "Unit Only"}{" "}
                      · Qty {item.qty}
                    </p>
                  </div>
                  <span className="shrink-0 font-bold text-[#0F1E2E] tabular-nums">
                    {formatRupiah(item.harga_snapshot * item.qty)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-3 space-y-1.5 px-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatRupiah(order.subtotal)}</span>
              </div>
              {(order.discount_amount ?? 0) > 0 && (
                <div className="flex justify-between font-semibold text-[#0E9F6E]">
                  <span>Diskon Voucher ({order.voucher_code})</span>
                  <span className="tabular-nums">
                    -{formatRupiah(order.discount_amount ?? 0)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Ongkir Kurir Toko</span>
                <span className="tabular-nums">{formatRupiah(order.ongkir)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-[#0F1E2E]">
                <span>Total</span>
                <span className="tabular-nums">{formatRupiah(order.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
