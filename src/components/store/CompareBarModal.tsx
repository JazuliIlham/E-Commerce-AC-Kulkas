"use client";

import React from "react";
import Link from "next/link";
import { GitCompareArrows, Trash2, X } from "lucide-react";
import { useCompareStore } from "@/store/useCompareStore";
import { formatRupiah } from "@/lib/utils";
import { formatSpecLabel, formatSpecValue } from "@/types/specs";
import { Badge, Button } from "@/components/ui/primitives";

export function CompareBarModal() {
  const {
    products,
    isModalOpen,
    removeProduct,
    clear,
    openModal,
    closeModal,
  } = useCompareStore();

  if (products.length === 0) return null;

  const allSpecKeys = Array.from(
    new Set(
      products.flatMap((p) => Object.keys(p.specifications || {}))
    )
  );

  return (
    <>
      {/* Floating Compare Tray */}
      <div className="fixed bottom-5 left-4 z-30 flex max-w-[calc(100vw-8.5rem)] items-center gap-2 rounded-2xl border border-[#0056B3] bg-white px-3.5 py-2.5 shadow-xl print:hidden">
        <GitCompareArrows className="h-4 w-4 shrink-0 text-[#0056B3]" />
        <div className="hidden items-center gap-1.5 sm:flex">
          {products.map((p) => (
            <span
              key={p.id}
              className="inline-flex items-center gap-1 rounded-lg bg-[#F6F8FA] px-2 py-1 text-[11px] font-semibold text-[#0F1E2E]"
            >
              <span className="max-w-[90px] truncate">{p.merek}</span>
              <button
                type="button"
                onClick={() => removeProduct(p.id)}
                className="text-slate-400 hover:text-red-600 cursor-pointer"
                aria-label={`Hapus ${p.nama} dari perbandingan`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
        <span className="text-xs font-bold text-[#0F1E2E] sm:hidden">
          {products.length}/3 Unit
        </span>

        <Button
          size="sm"
          onClick={openModal}
          disabled={products.length < 2}
          title={products.length < 2 ? "Pilih minimal 2 produk" : undefined}
        >
          Bandingkan ({products.length})
        </Button>

        <button
          type="button"
          onClick={clear}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600 cursor-pointer"
          aria-label="Bersihkan perbandingan"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Side-by-Side Comparison Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E2E]/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Perbandingan Spesifikasi Produk"
        >
          <div className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-2">
                <GitCompareArrows className="h-5 w-5 text-[#0056B3]" />
                <h2 className="text-base font-extrabold text-[#0F1E2E] sm:text-lg">
                  Perbandingan Spesifikasi Produk ({products.length} Unit)
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Tutup perbandingan"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-auto p-5">
              <table className="w-full min-w-[580px] border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="w-40 py-3 pr-4 align-top font-bold text-slate-500">
                      Spesifikasi
                    </th>
                    {products.map((p) => (
                      <th key={p.id} className="w-56 px-3 py-3 align-top">
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <img
                            src={p.foto?.[0] || "/images/products/ac-daikin.svg"}
                            alt={p.nama}
                            className="mx-auto h-24 w-full object-contain"
                          />
                          <Link
                            href={`/products/${p.slug}`}
                            onClick={closeModal}
                            className="mt-2 line-clamp-2 block text-xs font-bold text-[#0F1E2E] hover:text-[#0056B3]"
                          >
                            {p.nama}
                          </Link>
                          <p className="mt-1 text-sm font-extrabold text-[#0056B3] tabular-nums">
                            {formatRupiah(p.harga)}
                          </p>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-600">Merek</td>
                    {products.map((p) => (
                      <td key={p.id} className="px-3 py-3 font-semibold text-[#0F1E2E]">
                        {p.merek}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-600">Stok</td>
                    {products.map((p) => (
                      <td key={p.id} className="px-3 py-3">
                        <Badge tone={p.stok > 0 ? "green" : "red"}>
                          {p.stok > 0 ? `Tersedia (${p.stok})` : "Habis"}
                        </Badge>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-600">Garansi</td>
                    {products.map((p) => (
                      <td key={p.id} className="px-3 py-3 text-xs text-slate-600">
                        {p.garansi}
                      </td>
                    ))}
                  </tr>
                  {allSpecKeys.map((specKey) => (
                    <tr key={specKey} className="bg-[#F6F8FA]/50">
                      <td className="py-3 pr-4 font-semibold text-slate-600">
                        {formatSpecLabel(specKey)}
                      </td>
                      {products.map((p) => (
                        <td
                          key={p.id}
                          className="px-3 py-3 font-medium text-[#0F1E2E]"
                        >
                          {formatSpecValue(
                            specKey,
                            p.specifications?.[specKey]
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <td className="py-4 pr-4" />
                    {products.map((p) => (
                      <td key={p.id} className="px-3 py-4">
                        <Link href={`/products/${p.slug}`} onClick={closeModal}>
                          <Button size="sm" className="w-full">
                            Pilih Paket
                          </Button>
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
