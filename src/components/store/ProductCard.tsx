"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Eye, GitCompareArrows, ShieldCheck, Wrench, X, Zap } from "lucide-react";
import { getProductDiscountPercent } from "@/lib/discounts";
import { useCompareStore } from "@/store/useCompareStore";
import { formatRupiah } from "@/lib/utils";
import { formatSpecLabel, formatSpecValue } from "@/types/specs";
import type { Product } from "@/types/database.types";
import { Badge, Button } from "@/components/ui/primitives";

export function ProductCard({ product }: { product: Product }) {
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const { products: comparedProducts, toggleProduct } = useCompareStore();
  const isCompared = comparedProducts.some((p) => p.id === product.id);

  const isOutOfStock = product.stok <= 0;
  const discountPct = getProductDiscountPercent(product.harga, product.harga_coret);
  const specs = product.specifications || {};
  const pkOrLiter = specs.pk
    ? String(specs.pk)
    : specs.kapasitas_liter
      ? `${specs.kapasitas_liter} Liter`
      : null;
  const dayaWatt = specs.daya_watt ? String(specs.daya_watt) : null;
  const mainPhoto = product.foto?.[0] || "/images/products/ac-daikin.svg";
  const topSpecs = Object.entries(specs).slice(0, 5);

  return (
    <>
      <article className="group flex flex-col overflow-hidden rounded-xl border border-[#DBE3EC] bg-white transition-all hover:border-[#0066CC] hover:shadow-md">
        <div className="relative aspect-[16/11] border-b border-slate-100 bg-white p-4">
          <Link href={`/products/${product.slug}`} className="block h-full w-full">
            <img
              src={mainPhoto}
              alt={product.nama}
              className={`h-full w-full object-contain transition-all duration-300 ease-out group-hover:-translate-y-1 group-hover:scale-110 group-hover:drop-shadow-[0_12px_16px_rgba(15,30,46,0.16)] motion-reduce:transform-none ${
                isOutOfStock ? "opacity-75" : ""
              }`}
            />
          </Link>

          <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap gap-1">
            {pkOrLiter && (
              <span className="rounded bg-[#0056B3] px-2 py-0.5 text-[10px] font-bold text-white">
                {pkOrLiter}
              </span>
            )}
            <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#0F1E2E]">
              {product.merek}
            </span>
          </div>

          {!isOutOfStock && (
            <button
              type="button"
              onClick={() => setQuickViewOpen(true)}
              className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#0F1E2E] opacity-90 shadow-sm hover:border-[#0066CC] hover:text-[#0066CC] sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
            >
              <Eye className="h-3 w-3" />
              Lihat Cepat
            </button>
          )}

          {isOutOfStock ? (
            <div className="pointer-events-none absolute right-2.5 top-2.5">
              <span className="rounded bg-red-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
                Stok Habis
              </span>
            </div>
          ) : (
            discountPct > 0 && (
              <div className="pointer-events-none absolute right-2.5 top-2.5">
                <span className="rounded bg-red-600 px-2 py-1 text-[10px] font-extrabold text-white shadow-sm">
                  -{discountPct}%
                </span>
              </div>
            )
          )}
        </div>

        <div className="flex flex-1 flex-col p-3.5">
          <Link
            href={`/products/${product.slug}`}
            className="line-clamp-2 min-h-[2.4rem] text-xs font-bold leading-snug text-[#0F1E2E] group-hover:text-[#0066CC] sm:text-sm"
          >
            {product.nama}
          </Link>

          <div className="mt-2">
            <p className="text-[11px] text-slate-500">Mulai harga unit</p>
            <div className="flex flex-wrap items-baseline gap-2">
              <p className="text-base font-extrabold text-[#0056B3] tabular-nums sm:text-lg">
                {formatRupiah(product.harga)}
              </p>
              {discountPct > 0 && product.harga_coret && (
                <span className="text-xs font-medium text-slate-400 line-through tabular-nums">
                  {formatRupiah(product.harga_coret)}
                </span>
              )}
            </div>
          </div>

          {/* Crisp Operational Status Chips (inspired by technical B2C catalogs) */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {isOutOfStock ? (
              <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                Stok Habis
              </span>
            ) : (
              <span className="rounded bg-[#0E9F6E] px-2 py-0.5 text-[10px] font-bold text-white">
                Ready Stock ({product.stok})
              </span>
            )}
            {dayaWatt && (
              <span className="inline-flex items-center gap-0.5 rounded border border-slate-200 bg-[#F6F8FA] px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                <Zap className="h-2.5 w-2.5 text-[#D97706]" />
                {dayaWatt}
              </span>
            )}
          </div>

          <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0E9F6E]" />
            <span className="line-clamp-1">{product.garansi}</span>
          </p>

          <div className="mt-auto pt-3 space-y-1.5">
            <Link
              href={`/products/${product.slug}`}
              className={`flex h-9 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-colors ${
                isOutOfStock
                  ? "border border-slate-200 bg-slate-100 text-slate-500"
                  : "bg-[#0F1E2E] text-white hover:bg-[#0056B3]"
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>{isOutOfStock ? "Lihat Detail" : "Pilih Unit / Pasang"}</span>
            </Link>

            <button
              type="button"
              onClick={() => toggleProduct(product)}
              className={`flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                isCompared
                  ? "border-[#0056B3] bg-blue-50 text-[#0056B3]"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
              }`}
            >
              <GitCompareArrows className="h-3 w-3" />
              <span>{isCompared ? "Dipilih untuk Dibandingkan" : "Bandingkan"}</span>
            </button>
          </div>
        </div>
      </article>

      {/* Quick View Modal */}
      {quickViewOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E2E]/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Ringkasan cepat ${product.nama}`}
        >
          <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Badge tone="blue">{product.merek}</Badge>
                {pkOrLiter && <Badge tone="neutral">{pkOrLiter}</Badge>}
              </div>
              <button
                type="button"
                onClick={() => setQuickViewOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                aria-label="Tutup ringkasan cepat"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-5 p-5 sm:grid-cols-12">
              <div className="flex items-center justify-center rounded-xl bg-[#F6F8FA] p-4 sm:col-span-5">
                <img
                  src={mainPhoto}
                  alt={product.nama}
                  className="max-h-40 w-full object-contain"
                />
              </div>

              <div className="sm:col-span-7">
                <h3 className="text-base font-extrabold text-[#0F1E2E]">
                  {product.nama}
                </h3>
                <p className="mt-1.5 text-xl font-extrabold text-[#0056B3] tabular-nums">
                  {formatRupiah(product.harga)}
                </p>
                <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                  {product.deskripsi}
                </p>

                <dl className="mt-3 space-y-1.5 rounded-xl bg-[#F6F8FA] p-3 text-xs">
                  {topSpecs.map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2">
                      <dt className="text-slate-500">{formatSpecLabel(k)}</dt>
                      <dd className="font-semibold text-[#0F1E2E]">
                        {formatSpecValue(k, v)}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-4 flex gap-2">
                  <Link
                    href={`/products/${product.slug}`}
                    onClick={() => setQuickViewOpen(false)}
                    className="flex-1"
                  >
                    <Button className="w-full" size="sm">
                      Pilih Unit / Pasang
                    </Button>
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setQuickViewOpen(false)}
                  >
                    Tutup
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
