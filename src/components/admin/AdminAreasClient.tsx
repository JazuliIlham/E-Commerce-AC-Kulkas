"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Edit3, MapPin, Plus, X } from "lucide-react";
import {
  saveServiceAreaAction,
  toggleServiceAreaActiveAction,
} from "@/actions/areas";
import { SHIPPING_ZONES } from "@/config/store";
import { formatRupiah } from "@/lib/utils";
import type { ServiceArea } from "@/types/database.types";
import { Badge, Button, Input, Select } from "@/components/ui/primitives";

export function AdminAreasClient({ areas }: { areas: ServiceArea[] }) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceArea | null>(null);
  const [kecamatan, setKecamatan] = useState("");
  const [kota, setKota] = useState<"Surabaya" | "Sidoarjo">("Sidoarjo");
  const [ongkir, setOngkir] = useState("50000");
  const [aktif, setAktif] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openNew() {
    setEditing(null);
    setKecamatan("");
    setKota("Sidoarjo");
    setOngkir(String(SHIPPING_ZONES.SIDOARJO.flatRate));
    setAktif(true);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(area: ServiceArea) {
    setEditing(area);
    setKecamatan(area.kecamatan);
    setKota(area.kota === "Surabaya" ? "Surabaya" : "Sidoarjo");
    setOngkir(String(area.ongkir));
    setAktif(area.aktif);
    setError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await saveServiceAreaAction({
      id: editing?.id,
      kecamatan,
      kota,
      ongkir: Number(ongkir),
      aktif,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || "Gagal menyimpan area.");
      return;
    }
    setModalOpen(false);
    router.refresh();
  }

  async function handleToggle(area: ServiceArea) {
    await toggleServiceAreaActiveAction(area.id, !area.aktif);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F1E2E]">
            Area Jangkauan &amp; Tarif Ongkir
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Atur kecamatan yang dilayani kurir toko beserta tarif ongkir flat masing-masing.
          </p>
        </div>

        <Button onClick={openNew}>
          <Plus className="h-4 w-4" />
          Tambah Kecamatan
        </Button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#DBE3EC] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-[#F6F8FA] text-xs font-bold text-slate-600">
            <tr>
              <th className="px-4 py-3">Kecamatan</th>
              <th className="px-4 py-3">Kota / Kabupaten</th>
              <th className="px-4 py-3">Ongkir Kurir Toko</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {areas.map((area) => (
              <tr key={area.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-bold text-[#0F1E2E]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#0066CC]" />
                    {area.kecamatan}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">{area.kota}</td>
                <td className="px-4 py-3 font-bold text-[#0F1E2E] tabular-nums">
                  {formatRupiah(area.ongkir)}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={area.aktif ? "green" : "neutral"}>
                    {area.aktif ? "Aktif" : "Nonaktif"}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEdit(area)}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleToggle(area)}
                    >
                      {area.aktif ? "Nonaktifkan" : "Aktifkan"}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E2E]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h2 className="text-lg font-extrabold text-[#0F1E2E]">
                {editing ? "Edit Area Jangkauan" : "Tambah Kecamatan Baru"}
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
                  Kota / Kabupaten *
                </label>
                <Select
                  value={kota}
                  onChange={(e) => {
                    const nextKota =
                      e.target.value === "Surabaya" ? "Surabaya" : "Sidoarjo";
                    setKota(nextKota);
                    if (!editing) {
                      setOngkir(
                        String(
                          nextKota === "Surabaya"
                            ? SHIPPING_ZONES.SURABAYA.flatRate
                            : SHIPPING_ZONES.SIDOARJO.flatRate
                        )
                      );
                    }
                  }}
                >
                  <option value="Surabaya">Surabaya</option>
                  <option value="Sidoarjo">Sidoarjo</option>
                </Select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Kecamatan *
                </label>
                <Input
                  value={kecamatan}
                  onChange={(e) => setKecamatan(e.target.value)}
                  placeholder="Contoh: Sukodono"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tarif Ongkir Flat (Rp) *
                </label>
                <Input
                  type="number"
                  min={0}
                  step={5000}
                  value={ongkir}
                  onChange={(e) => setOngkir(e.target.value)}
                  required
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={aktif}
                  onChange={(e) => setAktif(e.target.checked)}
                  className="h-4 w-4 accent-[#0066CC]"
                />
                Aktif (dapat dipilih pembeli saat checkout)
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
                  {submitting ? "Menyimpan..." : "Simpan Area"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
