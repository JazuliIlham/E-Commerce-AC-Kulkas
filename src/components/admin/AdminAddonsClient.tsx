"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Edit3, Plus, Wrench, X } from "lucide-react";
import { saveAddonAction, toggleAddonActiveAction } from "@/actions/addons";
import { getEffectiveAddonPrice } from "@/lib/discounts";
import { formatRupiah } from "@/lib/utils";
import type { Addon } from "@/types/database.types";
import { Badge, Button, Input, Textarea } from "@/components/ui/primitives";

const CLASS_OPTIONS = [
  { value: "ac-05-1pk", label: "AC 0,5 – 1 PK" },
  { value: "ac-15-2pk", label: "AC 1,5 – 2 PK" },
  { value: "kulkas-standar", label: "Kulkas Standar" },
  { value: "kulkas-besar", label: "Kulkas Besar (Side-by-Side)" },
];

export function AdminAddonsClient({ addons }: { addons: Addon[] }) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Addon | null>(null);
  const [nama, setNama] = useState("");
  const [harga, setHarga] = useState("450000");
  const [diskonBundling, setDiskonBundling] = useState("50000");
  const [kelasBerlaku, setKelasBerlaku] = useState<string[]>(["ac-05-1pk"]);
  const [deskripsi, setDeskripsi] = useState("");
  const [garansiPasang, setGaransiPasang] = useState("Garansi jasa pasang 30 hari");
  const [aktif, setAktif] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openNew() {
    setEditing(null);
    setNama("");
    setHarga("450000");
    setDiskonBundling("50000");
    setKelasBerlaku(["ac-05-1pk"]);
    setDeskripsi("");
    setGaransiPasang("Garansi jasa pasang 30 hari");
    setAktif(true);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(addon: Addon) {
    setEditing(addon);
    setNama(addon.nama);
    setHarga(String(addon.harga));
    setDiskonBundling(String(addon.diskon_bundling || 0));
    setKelasBerlaku(addon.kelas_berlaku || []);
    setDeskripsi(addon.deskripsi);
    setGaransiPasang(addon.garansi_pasang || "Garansi jasa pasang 30 hari");
    setAktif(addon.aktif);
    setError(null);
    setModalOpen(true);
  }

  function toggleClass(cls: string) {
    setKelasBerlaku((prev) =>
      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res = await saveAddonAction({
      id: editing?.id,
      nama,
      harga: Number(harga),
      diskon_bundling: Number(diskonBundling || 0),
      kelas_berlaku: kelasBerlaku,
      deskripsi,
      garansi_pasang: garansiPasang,
      aktif,
    });

    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || "Gagal menyimpan paket jasa pasang.");
      return;
    }

    setModalOpen(false);
    router.refresh();
  }

  async function handleToggle(addon: Addon) {
    await toggleAddonActiveAction(addon.id, !addon.aktif);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F1E2E]">
            Paket Jasa Pasang
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Atur harga, cakupan material, dan kelas produk yang kompatibel per paket jasa.
          </p>
        </div>

        <Button onClick={openNew}>
          <Plus className="h-4 w-4" />
          Tambah Paket Jasa
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {addons.map((addon) => (
          <div
            key={addon.id}
            className="flex flex-col justify-between rounded-2xl border border-[#DBE3EC] bg-white p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-[#0E9F6E]" />
                  <h2 className="text-base font-bold text-[#0F1E2E]">
                    {addon.nama}
                  </h2>
                </div>
                <Badge tone={addon.aktif ? "green" : "neutral"}>
                  {addon.aktif ? "Aktif" : "Nonaktif"}
                </Badge>
              </div>

              {(() => {
                const eff = getEffectiveAddonPrice(addon);
                return (
                  <div className="mt-2 flex flex-wrap items-baseline gap-2">
                    <p className="text-lg font-extrabold text-[#0066CC] tabular-nums">
                      {formatRupiah(eff.finalPrice)}
                    </p>
                    {eff.bundleDiscount > 0 && (
                      <>
                        <span className="text-xs text-slate-400 line-through tabular-nums">
                          {formatRupiah(eff.originalPrice)}
                        </span>
                        <Badge tone="green">
                          Hemat Bundling {formatRupiah(eff.bundleDiscount)}
                        </Badge>
                      </>
                    )}
                  </div>
                );
              })()}

              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {addon.deskripsi}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {addon.kelas_berlaku.map((cls) => (
                  <Badge key={cls} tone="blue">
                    {cls}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <Button size="sm" variant="outline" onClick={() => openEdit(addon)}>
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleToggle(addon)}
              >
                {addon.aktif ? "Nonaktifkan" : "Aktifkan"}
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
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h2 className="text-lg font-extrabold text-[#0F1E2E]">
                {editing ? "Edit Paket Jasa Pasang" : "Tambah Paket Jasa Pasang"}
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
                  Nama Paket Jasa *
                </label>
                <Input
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: Pasang AC Standar (0,5 - 1 PK)"
                  required
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Harga Normal Jasa (Rp) *
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={harga}
                    onChange={(e) => setHarga(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Diskon Bundling Unit+Pasang (Rp)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={diskonBundling}
                    onChange={(e) => setDiskonBundling(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-700">
                  Kelas Produk yang Berlaku *
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {CLASS_OPTIONS.map((opt) => (
                    <label
                      key={opt.value}
                      className="flex items-center gap-2 rounded-xl border border-slate-200 p-2.5 text-xs font-medium cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={kelasBerlaku.includes(opt.value)}
                        onChange={() => toggleClass(opt.value)}
                        className="h-4 w-4 accent-[#0066CC]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Deskripsi Cakupan &amp; Material *
                </label>
                <Textarea
                  rows={3}
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Garansi Pemasangan
                </label>
                <Input
                  value={garansiPasang}
                  onChange={(e) => setGaransiPasang(e.target.value)}
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aktif}
                  onChange={(e) => setAktif(e.target.checked)}
                  className="h-4 w-4 accent-[#0066CC]"
                />
                Aktif (dapat dipilih pembeli)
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
                  {submitting ? "Menyimpan..." : "Simpan Paket"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
