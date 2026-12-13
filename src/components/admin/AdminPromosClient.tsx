"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Edit3, Plus, TicketPercent, X } from "lucide-react";
import {
  saveVoucherAction,
  toggleVoucherActiveAction,
} from "@/actions/promos";
import { formatDateTimeWib, formatRupiah } from "@/lib/utils";
import type { Voucher } from "@/types/database.types";
import { Badge, Button, Input, Select } from "@/components/ui/primitives";

export function AdminPromosClient({ vouchers }: { vouchers: Voucher[] }) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Voucher | null>(null);
  const [kode, setKode] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [tipe, setTipe] = useState<"nominal" | "persen">("nominal");
  const [nilai, setNilai] = useState("50000");
  const [maksDiskon, setMaksDiskon] = useState("");
  const [minSubtotal, setMinSubtotal] = useState("3000000");
  const [minQty, setMinQty] = useState("1");
  const [kuota, setKuota] = useState("50");
  const [berlakuSampai, setBerlakuSampai] = useState("");
  const [aktif, setAktif] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openNew() {
    setEditing(null);
    setKode("");
    setDeskripsi("");
    setTipe("nominal");
    setNilai("50000");
    setMaksDiskon("");
    setMinSubtotal("3000000");
    setMinQty("1");
    setKuota("50");
    setBerlakuSampai("");
    setAktif(true);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(v: Voucher) {
    setEditing(v);
    setKode(v.kode);
    setDeskripsi(v.deskripsi);
    setTipe(v.tipe);
    setNilai(String(v.nilai));
    setMaksDiskon(v.maks_diskon ? String(v.maks_diskon) : "");
    setMinSubtotal(String(v.min_subtotal));
    setMinQty(String(v.min_qty));
    setKuota(String(v.kuota));
    setBerlakuSampai(v.berlaku_sampai ? v.berlaku_sampai.slice(0, 16) : "");
    setAktif(v.aktif);
    setError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await saveVoucherAction({
      id: editing?.id,
      kode,
      deskripsi,
      tipe,
      nilai: Number(nilai),
      maks_diskon: tipe === "persen" && maksDiskon ? Number(maksDiskon) : null,
      min_subtotal: Number(minSubtotal || 0),
      min_qty: Number(minQty || 1),
      kuota: Number(kuota || 50),
      berlaku_sampai: berlakuSampai || null,
      aktif,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || "Gagal menyimpan voucher.");
      return;
    }
    setModalOpen(false);
    router.refresh();
  }

  async function handleToggle(v: Voucher) {
    await toggleVoucherActiveAction(v.id, !v.aktif);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F1E2E]">
            Promo &amp; Kode Voucher
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kelola kode promo checkout dengan batas minimal belanja, minimal unit, kuota, dan masa berlaku.
          </p>
        </div>

        <Button onClick={openNew}>
          <Plus className="h-4 w-4" />
          Tambah Voucher
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {vouchers.map((v) => (
          <div
            key={v.id}
            className="flex flex-col justify-between rounded-2xl border border-[#DBE3EC] bg-white p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <TicketPercent className="h-5 w-5 text-[#0066CC]" />
                  <span className="font-mono-tech rounded-lg bg-blue-50 px-2.5 py-1 text-sm font-extrabold text-[#0056B3]">
                    {v.kode}
                  </span>
                </div>
                <Badge tone={v.aktif ? "green" : "neutral"}>
                  {v.aktif ? "Aktif" : "Nonaktif"}
                </Badge>
              </div>

              <p className="mt-2.5 text-lg font-extrabold text-[#0F1E2E]">
                {v.tipe === "nominal"
                  ? `Potongan ${formatRupiah(v.nilai)}`
                  : `Diskon ${v.nilai}%${v.maks_diskon ? ` (maks. ${formatRupiah(v.maks_diskon)})` : ""}`}
              </p>
              <p className="mt-1 text-xs text-slate-600">{v.deskripsi}</p>

              <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-600">
                <span className="rounded bg-[#F6F8FA] px-2 py-1">
                  Min. belanja: {formatRupiah(v.min_subtotal)}
                </span>
                <span className="rounded bg-[#F6F8FA] px-2 py-1">
                  Min. {v.min_qty} unit
                </span>
                <span className="rounded bg-[#F6F8FA] px-2 py-1">
                  Terpakai: {v.terpakai} / {v.kuota}
                </span>
                {v.berlaku_sampai && (
                  <span className="rounded bg-amber-50 px-2 py-1 text-amber-900">
                    s/d {formatDateTimeWib(v.berlaku_sampai)}
                  </span>
                )}
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
              <Button size="sm" variant="outline" onClick={() => openEdit(v)}>
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </Button>
              <Button size="sm" variant="ghost" onClick={() => handleToggle(v)}>
                {v.aktif ? "Nonaktifkan" : "Aktifkan"}
              </Button>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E2E]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h2 className="text-lg font-extrabold text-[#0F1E2E]">
                {editing ? "Edit Kode Voucher" : "Tambah Kode Voucher"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Kode Voucher *
                </label>
                <Input
                  value={kode}
                  onChange={(e) => setKode(e.target.value.toUpperCase())}
                  placeholder="Contoh: JAZULI50"
                  className="font-mono-tech uppercase"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Deskripsi Promo *
                </label>
                <Input
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  placeholder="Potongan Rp 50.000 minimal belanja 3 juta"
                  required
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tipe Diskon *
                  </label>
                  <Select
                    value={tipe}
                    onChange={(e) =>
                      setTipe(e.target.value === "persen" ? "persen" : "nominal")
                    }
                  >
                    <option value="nominal">Potongan Nominal (Rp)</option>
                    <option value="persen">Persentase (%)</option>
                  </Select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    {tipe === "nominal" ? "Nominal Potongan (Rp) *" : "Persentase (%) *"}
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={tipe === "persen" ? 90 : undefined}
                    value={nilai}
                    onChange={(e) => setNilai(e.target.value)}
                    required
                  />
                </div>
              </div>

              {tipe === "persen" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Maksimal Potongan (Rp, opsional)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={maksDiskon}
                    onChange={(e) => setMaksDiskon(e.target.value)}
                    placeholder="Contoh: 250000"
                  />
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Min. Belanja (Rp)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={minSubtotal}
                    onChange={(e) => setMinSubtotal(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Min. Jumlah Unit
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={minQty}
                    onChange={(e) => setMinQty(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Kuota Klaim
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={kuota}
                    onChange={(e) => setKuota(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Berlaku Sampai (Opsional)
                </label>
                <Input
                  type="datetime-local"
                  value={berlakuSampai}
                  onChange={(e) => setBerlakuSampai(e.target.value)}
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aktif}
                  onChange={(e) => setAktif(e.target.checked)}
                  className="h-4 w-4 accent-[#0066CC]"
                />
                Aktif (dapat digunakan saat checkout)
              </label>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalOpen(false)}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Menyimpan..." : "Simpan Voucher"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
