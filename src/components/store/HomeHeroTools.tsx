"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, MapPin, Ruler, XCircle } from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import type { ServiceArea } from "@/types/database.types";
import { Select } from "@/components/ui/primitives";

export function HomeHeroTools({ areas }: { areas: ServiceArea[] }) {
  const [selectedArea, setSelectedArea] = useState<string>("Sukodono");
  const [customArea, setCustomArea] = useState<string>("");
  const [roomAreaM2, setRoomAreaM2] = useState<number>(14);

  const areaQuery = customArea.trim() || selectedArea;
  const matchedArea = areas.find(
    (a) => a.kecamatan.toLowerCase() === areaQuery.toLowerCase()
  );

  const recommendedPk =
    roomAreaM2 <= 12
      ? "0.5 PK"
      : roomAreaM2 <= 18
        ? "1 PK"
        : roomAreaM2 <= 24
          ? "1.5 PK"
          : "2 PK";

  return (
    <div className="rounded-2xl border border-[#DBE3EC] bg-white p-5 shadow-sm">
      <div className="border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0F1E2E]">
          <MapPin className="h-4 w-4 text-[#0066CC]" />
          <span>Cek Jangkauan Kurir & Ongkir Toko</span>
        </div>
        <div className="mt-3 space-y-2">
          <Select
            aria-label="Pilih kecamatan jangkauan"
            value={selectedArea}
            onChange={(e) => {
              setSelectedArea(e.target.value);
              setCustomArea("");
            }}
          >
            {areas.map((area) => (
              <option key={area.id} value={area.kecamatan}>
                {area.kota} — {area.kecamatan}
              </option>
            ))}
          </Select>

          <input
            type="text"
            value={customArea}
            onChange={(e) => setCustomArea(e.target.value)}
            placeholder="Atau ketik nama kecamatan lain untuk cek..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-[#F6F8FA] px-3 text-xs text-[#0F1E2E] placeholder:text-slate-400 focus:border-[#0066CC] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="mt-3 rounded-xl bg-[#F6F8FA] p-3 text-xs">
          {matchedArea ? (
            <div className="flex items-start gap-2 text-[#0E9F6E]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">
                  {matchedArea.kecamatan} ({matchedArea.kota}) terjangkau kurir toko
                </p>
                <p className="mt-0.5 text-slate-600">
                  Ongkir flat:{" "}
                  <strong className="text-[#0F1E2E] tabular-nums">
                    {formatRupiah(matchedArea.ongkir)}
                  </strong>{" "}
                  per pengiriman
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2 text-red-700">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">
                  Kecamatan &ldquo;{areaQuery}&rdquo; belum di area jangkauan
                </p>
                <p className="mt-0.5 text-slate-600">
                  Saat ini kurir toko melayani Surabaya &amp; Sidoarjo (Waru, Taman, Gedangan, Buduran, Sidoarjo Kota).
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="pt-4">
        <div className="flex items-center justify-between text-sm font-bold text-[#0F1E2E]">
          <span className="flex items-center gap-2">
            <Ruler className="h-4 w-4 text-[#0066CC]" />
            Panduan Cepat PK AC
          </span>
          <span className="font-mono-tech text-xs font-semibold text-[#0066CC] tabular-nums">
            {roomAreaM2} m²
          </span>
        </div>

        <input
          type="range"
          min={6}
          max={36}
          step={1}
          value={roomAreaM2}
          onChange={(e) => setRoomAreaM2(Number(e.target.value))}
          className="mt-3 w-full accent-[#0066CC]"
          aria-label="Luas ruangan dalam meter persegi"
        />

        <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
          <span>6 m² (Kamar kecil)</span>
          <span>36 m² (Ruang besar)</span>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2.5">
          <div>
            <p className="text-[11px] text-slate-600">Rekomendasi kapasitas</p>
            <p className="text-sm font-extrabold text-[#0F1E2E]">
              AC {recommendedPk}
            </p>
          </div>
          <Link
            href={`/products?kategori=ac&pk=${encodeURIComponent(recommendedPk)}`}
            className="rounded-lg bg-[#0066CC] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0052A3]"
          >
            Cari AC {recommendedPk}
          </Link>
        </div>
      </div>
    </div>
  );
}
