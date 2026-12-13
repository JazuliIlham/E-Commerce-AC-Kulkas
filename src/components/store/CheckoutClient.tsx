"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Script from "next/script";
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  ShoppingBag,
  TicketPercent,
  Truck,
  Wrench,
} from "lucide-react";
import { RETURN_AND_WARRANTY_POLICY, STORE_CONFIG } from "@/config/store";
import {
  applyVoucherPreviewAction,
  submitCheckoutAction,
} from "@/actions/checkout";
import type { CustomerSession } from "@/lib/customer-auth";
import { checkoutSchema } from "@/schemas/checkout.schema";
import { useCartStore } from "@/store/useCartStore";
import { resolveServiceArea, type DeliveryDateOption } from "@/lib/shipping";
import { formatRupiah } from "@/lib/utils";
import type { ServiceArea } from "@/types/database.types";
import { DeliveryDatePicker } from "@/components/store/DeliveryDatePicker";
import { Button, Input, Textarea } from "@/components/ui/primitives";

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: () => void;
          onPending?: () => void;
          onError?: () => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

export function CheckoutClient({
  serviceAreas,
  deliveryDates,
  cutoffPassed,
  wibTimeLabel,
  dateCounts,
  maxDailyDeliveries,
  midtransClientKey,
  midtransSnapUrl,
  isMidtransLive,
  customer,
}: {
  serviceAreas: ServiceArea[];
  deliveryDates: DeliveryDateOption[];
  cutoffPassed: boolean;
  wibTimeLabel: string;
  dateCounts: Record<string, number>;
  maxDailyDeliveries: number;
  midtransClientKey: string;
  midtransSnapUrl: string;
  isMidtransLive: boolean;
  customer: CustomerSession | null;
}) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const { items, subtotal, hasInstallation, clearCart } = useCartStore();

  const [nama, setNama] = useState(customer?.name || "");
  const [whatsapp, setWhatsapp] = useState(customer?.whatsapp || "");
  const [alamat, setAlamat] = useState(customer?.defaultAlamat || "");
  const [kecamatanSelect, setKecamatanSelect] = useState(
    customer?.defaultKecamatan &&
      serviceAreas.some((a) => a.kecamatan === customer.defaultKecamatan)
      ? customer.defaultKecamatan
      : serviceAreas[0]?.kecamatan || ""
  );
  const [customKecamatan, setCustomKecamatan] = useState("");
  const firstAvailableDate =
    deliveryDates.find((d) => (dateCounts[d.value] || 0) < maxDailyDeliveries)
      ?.value ||
    deliveryDates[0]?.value ||
    "";
  const [tanggalKirim, setTanggalKirim] = useState(firstAvailableDate);
  const [catatanTeknisi, setCatatanTeknisi] = useState("");
  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<{
    kode: string;
    deskripsi: string;
    discountAmount: number;
  } | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [checkingVoucher, setCheckingVoucher] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-slate-500">
        Memuat halaman checkout...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#DBE3EC] bg-white p-10">
          <ShoppingBag className="mx-auto h-10 w-10 text-slate-400" />
          <h1 className="mt-3 text-xl font-extrabold text-[#0F1E2E]">
            Keranjang Belanja Kosong
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Tambahkan unit AC atau kulkas ke keranjang terlebih dahulu sebelum melakukan checkout.
          </p>
          <Link href="/products" className="mt-5 inline-block">
            <Button>Pilih Produk di Katalog</Button>
          </Link>
        </div>
      </div>
    );
  }

  const effectiveKecamatan =
    kecamatanSelect === "__OTHER__" ? customKecamatan : kecamatanSelect;
  const matchedArea = resolveServiceArea(effectiveKecamatan, serviceAreas);
  const needsInstall = hasInstallation();

  const estSubtotal = subtotal();
  const estDiscount = appliedVoucher ? appliedVoucher.discountAmount : 0;
  const estOngkir = matchedArea ? matchedArea.ongkir : 0;
  const estTotal = Math.max(0, estSubtotal - estDiscount) + estOngkir;

  async function handleApplyVoucher() {
    setVoucherError(null);
    if (!voucherInput.trim()) {
      setVoucherError("Masukkan kode voucher terlebih dahulu.");
      return;
    }
    setCheckingVoucher(true);
    const res = await applyVoucherPreviewAction({
      kode: voucherInput,
      items: items.map((item) => ({
        productId: item.productId,
        addonId: item.addonId,
        qty: item.qty,
      })),
    });
    setCheckingVoucher(false);
    if (!res.valid) {
      setAppliedVoucher(null);
      setVoucherError(res.reason);
      return;
    }
    setAppliedVoucher({
      kode: res.kode,
      deskripsi: res.deskripsi,
      discountAmount: res.discountAmount,
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!matchedArea) {
      setErrorMsg(
        `Kecamatan "${effectiveKecamatan || "-"}" belum termasuk area jangkauan kurir ${STORE_CONFIG.name} (Surabaya & Sidoarjo). Checkout tidak dapat dilanjutkan.`
      );
      return;
    }

    if (needsInstall && !catatanTeknisi.trim()) {
      setErrorMsg(
        "Catatan untuk teknisi wajib diisi karena pesanan Anda mencakup jasa pasang (contoh: lantai, akses tangga/lift, titik pasang)."
      );
      return;
    }

    const payload = {
      nama,
      whatsapp,
      alamat,
      kecamatan: matchedArea.kecamatan,
      tanggal_kirim: tanggalKirim,
      catatan_teknisi: catatanTeknisi,
      voucher_code: appliedVoucher?.kode || "",
      items: items.map((item) => ({
        productId: item.productId,
        addonId: item.addonId,
        qty: item.qty,
      })),
    };

    const clientCheck = checkoutSchema.safeParse(payload);
    if (!clientCheck.success) {
      const firstErr = Object.values(clientCheck.error.flatten().fieldErrors)
        .flat()
        .find(Boolean);
      setErrorMsg(firstErr || "Mohon periksa kembali isian formulir Anda.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitCheckoutAction(clientCheck.data);
      if (!res.ok || !res.invoice) {
        setErrorMsg(res.error || "Gagal memproses pesanan.");
        setSubmitting(false);
        return;
      }

      clearCart();

      if (
        res.paymentMode === "midtrans" &&
        res.snapToken &&
        typeof window !== "undefined" &&
        window.snap
      ) {
        window.snap.pay(res.snapToken, {
          onSuccess: () => router.push(`/order-status/${res.invoice}`),
          onPending: () => router.push(`/order-status/${res.invoice}`),
          onError: () => router.push(`/order-status/${res.invoice}`),
          onClose: () => router.push(`/order-status/${res.invoice}`),
        });
        return;
      }

      router.push(res.redirectUrl || `/order-status/${res.invoice}`);
    } catch {
      setErrorMsg("Terjadi gangguan jaringan saat membuat pesanan. Silakan coba lagi.");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {isMidtransLive && midtransClientKey && (
        <Script
          src={midtransSnapUrl}
          data-client-key={midtransClientKey}
          strategy="afterInteractive"
        />
      )}

      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#0F1E2E] sm:text-3xl">
            {customer ? "Checkout Pesanan" : "Checkout Tamu / Cepat"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Isi data pengiriman kurir toko &amp; pilih jadwal kedatangan. Pembayaran diproses via Midtrans (VA, QRIS, Cicilan Kartu Kredit, PayLater).
          </p>
        </div>

        {customer ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-[#0E9F6E]">
            Masuk sebagai <strong>{customer.name}</strong> · Pesanan tersimpan di Pesanan Saya
          </div>
        ) : (
          <Link
            href="/masuk?redirect=/checkout"
            className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-[#0056B3] hover:bg-blue-100"
          >
            Punya akun? Masuk agar tersimpan di riwayat
          </Link>
        )}
      </div>

      <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <p>{errorMsg}</p>
            </div>
          )}

          {/* Buyer Details */}
          <section className="rounded-2xl border border-[#DBE3EC] bg-white p-6">
            <h2 className="text-base font-bold text-[#0F1E2E]">
              1. Data Penerima &amp; Alamat
            </h2>

            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="co-nama"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Nama Lengkap Penerima *
                </label>
                <Input
                  id="co-nama"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: Rina Kusuma"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="co-wa"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Nomor WhatsApp Aktif *
                </label>
                <Input
                  id="co-wa"
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  required
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Konfirmasi invoice dan info keberangkatan teknisi dikirim otomatis ke nomor ini.
                </p>
              </div>

              <div>
                <label
                  htmlFor="co-kecamatan"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Kecamatan Pengiriman (Cek Area Jangkauan) *
                </label>
                <select
                  id="co-kecamatan"
                  value={kecamatanSelect}
                  onChange={(e) => setKecamatanSelect(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-sm text-[#0F1E2E] focus:border-[#0066CC] focus:outline-none"
                >
                  <optgroup label="Sidoarjo — Sekitar Toko (Rp 25.000 – Rp 50.000)">
                    {serviceAreas
                      .filter((a) => a.kota === "Sidoarjo")
                      .map((a) => (
                        <option key={a.id} value={a.kecamatan}>
                          {a.kecamatan} — {formatRupiah(a.ongkir)}
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="Surabaya (Ongkir Flat Rp 75.000)">
                    {serviceAreas
                      .filter((a) => a.kota === "Surabaya")
                      .map((a) => (
                        <option key={a.id} value={a.kecamatan}>
                          {a.kecamatan} — {formatRupiah(a.ongkir)}
                        </option>
                      ))}
                  </optgroup>
                  <option value="__OTHER__">
                    Kecamatan Lainnya (di luar daftar di atas)
                  </option>
                </select>

                {kecamatanSelect === "__OTHER__" && (
                  <Input
                    className="mt-2"
                    value={customKecamatan}
                    onChange={(e) => setCustomKecamatan(e.target.value)}
                    placeholder="Ketik nama kecamatan Anda..."
                  />
                )}

                {matchedArea ? (
                  <div className="mt-2 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-[#0E9F6E]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      Area {matchedArea.kecamatan} ({matchedArea.kota}) terlayani kurir toko · Ongkir{" "}
                      {formatRupiah(matchedArea.ongkir)}
                    </span>
                  </div>
                ) : (
                  <div className="mt-2 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Alamat di luar area jangkauan kurir {STORE_CONFIG.name} (hanya Surabaya &amp; Sidoarjo pilihan). Checkout diblokir agar pesanan tidak dibatalkan sepihak.
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="co-alamat"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Alamat Lengkap &amp; Patokan *
                </label>
                <Textarea
                  id="co-alamat"
                  rows={3}
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  placeholder="Nama jalan, nomor rumah/blok, RT/RW, kelurahan, dan patokan terdekat"
                  required
                />
              </div>
            </div>
          </section>

          {/* Delivery Date & Technician Notes */}
          <section className="rounded-2xl border border-[#DBE3EC] bg-white p-6">
            <h2 className="text-base font-bold text-[#0F1E2E]">
              2. Jadwal Kirim{needsInstall ? " & Pemasangan" : ""}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Jika memilih paket Unit + Pasang, pengiriman dan pemasangan dijadwalkan di hari yang sama.
            </p>

            <div className="mt-4">
              <DeliveryDatePicker
                options={deliveryDates}
                value={tanggalKirim}
                onChange={setTanggalKirim}
                cutoffPassed={cutoffPassed}
                wibTimeLabel={wibTimeLabel}
                dateCounts={dateCounts}
                maxDailyDeliveries={maxDailyDeliveries}
              />
            </div>

            <div className="mt-5">
              <label
                htmlFor="co-catatan"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              >
                <Wrench className="h-3.5 w-3.5 text-[#0E9F6E]" />
                <span>
                  Catatan untuk Teknisi / Kurir{" "}
                  {needsInstall ? "(Wajib diisi untuk paket pasang)" : "(Opsional)"}
                </span>
              </label>
              <Textarea
                id="co-catatan"
                rows={3}
                value={catatanTeknisi}
                onChange={(e) => setCatatanTeknisi(e.target.value)}
                required={needsInstall}
                placeholder="Contoh: Kamar lantai 2, tersedia akses tangga lebar, posisi outdoor di balkon belakang."
              />
            </div>
          </section>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-[#DBE3EC] bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-[#0F1E2E]">
              Ringkasan Pesanan
            </h2>

            <ul className="mt-4 divide-y divide-slate-100">
              {items.map((item) => (
                <li key={item.cartKey} className="py-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#0F1E2E]">
                        {item.productName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.addonName ? `+ ${item.addonName}` : "Unit Only"} · Qty:{" "}
                        {item.qty}
                      </p>
                    </div>
                    <span className="shrink-0 font-bold text-[#0F1E2E] tabular-nums">
                      {formatRupiah((item.unitPrice + item.addonPrice) * item.qty)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            {/* Voucher Code Box */}
            <div className="mt-4 border-t border-slate-200 pt-4">
              <label
                htmlFor="co-voucher"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#0F1E2E]"
              >
                <TicketPercent className="h-4 w-4 text-[#0066CC]" />
                <span>Punya Kode Voucher Promo?</span>
              </label>
              <div className="flex gap-2">
                <Input
                  id="co-voucher"
                  value={voucherInput}
                  onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                  placeholder="Mis. JAZULI50 atau KOSHEMAT"
                  className="h-10 font-mono-tech text-xs uppercase"
                  disabled={Boolean(appliedVoucher)}
                />
                {appliedVoucher ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setAppliedVoucher(null);
                      setVoucherInput("");
                      setVoucherError(null);
                    }}
                  >
                    Hapus
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={checkingVoucher}
                    onClick={handleApplyVoucher}
                  >
                    {checkingVoucher ? "Cek..." : "Pakai"}
                  </Button>
                )}
              </div>
              {voucherError && (
                <p className="mt-1.5 text-[11px] text-red-600">{voucherError}</p>
              )}
              {appliedVoucher && (
                <p className="mt-1.5 text-[11px] font-semibold text-[#0E9F6E]">
                  Voucher {appliedVoucher.kode} diterapkan ({appliedVoucher.deskripsi})
                </p>
              )}
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal Produk &amp; Jasa</span>
                <span className="font-semibold text-[#0F1E2E] tabular-nums">
                  {formatRupiah(estSubtotal)}
                </span>
              </div>
              {estDiscount > 0 && (
                <div className="flex justify-between text-[#0E9F6E]">
                  <span>Diskon Voucher ({appliedVoucher?.kode})</span>
                  <span className="font-bold tabular-nums">
                    -{formatRupiah(estDiscount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span className="flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-[#0066CC]" />
                  Ongkir Kurir Toko ({matchedArea?.kecamatan || "Luar Area"})
                </span>
                <span className="font-semibold text-[#0F1E2E] tabular-nums">
                  {matchedArea ? formatRupiah(estOngkir) : "-"}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-[#0F1E2E]">
                <span>Total Pembayaran</span>
                <span className="tabular-nums">{formatRupiah(estTotal)}</span>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-[#F6F8FA] p-3 text-[11px] leading-relaxed text-slate-600">
              {RETURN_AND_WARRANTY_POLICY.returnPolicy}
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={submitting || !matchedArea}
              className="mt-5 w-full"
            >
              <Lock className="h-4 w-4" />
              {submitting ? "Membuat Pesanan..." : "Buat Pesanan & Bayar Online"}
            </Button>

            <p className="mt-2.5 text-center text-[11px] text-slate-500">
              Mendukung Transfer Bank / VA, QRIS, Cicilan Kartu Kredit, dan PayLater via Midtrans.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
