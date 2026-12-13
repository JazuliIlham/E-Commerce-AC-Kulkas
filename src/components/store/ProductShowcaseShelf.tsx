"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Wrench, Zap } from "lucide-react";
import { getProductDiscountPercent } from "@/lib/discounts";
import { cn, formatRupiah } from "@/lib/utils";
import type { Product } from "@/types/database.types";

export function ProductShowcaseShelf({
  title,
  subtitle,
  viewAllHref,
  products,
  variant = "blue",
  showRankBadge = false,
}: {
  title: string;
  subtitle?: string;
  viewAllHref: string;
  products: Product[];
  variant?: "blue" | "amber";
  showRankBadge?: boolean;
}) {
  const trackRef = useRef<HTMLDivElement>(null);

  function scrollByCards(direction: -1 | 1) {
    if (!trackRef.current) return;
    const width = trackRef.current.clientWidth;
    trackRef.current.scrollBy({
      left: direction * Math.max(260, width * 0.75),
      behavior: "smooth",
    });
  }

  const isAmber = variant === "amber";

  return (
    <section
      className={cn(
        "relative rounded-2xl p-3.5 sm:p-5 shadow-sm",
        isAmber
          ? "bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#F59E0B]"
          : "bg-gradient-to-r from-[#004A99] via-[#0056B3] to-[#0066CC]"
      )}
    >
      {/* Shelf Header */}
      <div className="mb-3.5 flex items-center justify-between gap-3 px-1">
        <div>
          <h2
            className={cn(
              "text-base font-extrabold tracking-tight sm:text-lg",
              isAmber ? "text-[#0F1E2E]" : "text-white"
            )}
          >
            {title}
          </h2>
          {subtitle && (
            <p
              className={cn(
                "text-xs",
                isAmber ? "text-[#0F1E2E]/80 font-medium" : "text-blue-100"
              )}
            >
              {subtitle}
            </p>
          )}
        </div>

        <Link
          href={viewAllHref}
          className={cn(
            "shrink-0 rounded-full px-3 py-1 text-xs font-bold transition-colors",
            isAmber
              ? "bg-[#0F1E2E] text-white hover:bg-[#1E3348]"
              : "bg-white/15 text-white hover:bg-white/25"
          )}
        >
          Lihat Semua
        </Link>
      </div>

      {/* Carousel Container with Left/Right Circular Arrows */}
      <div className="relative">
        <button
          type="button"
          onClick={() => scrollByCards(-1)}
          aria-label={`Geser ${title} ke kiri`}
          className="absolute -left-2 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0F1E2E] shadow-md transition-transform hover:scale-105 sm:flex cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div
          ref={trackRef}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {products.map((product, index) => {
            const specs = product.specifications || {};
            const pkOrLiter = specs.pk
              ? String(specs.pk)
              : specs.kapasitas_liter
                ? `${specs.kapasitas_liter} L`
                : null;
            const dayaWatt = specs.daya_watt ? String(specs.daya_watt) : null;
            const isOutOfStock = product.stok <= 0;
            const discountPct = getProductDiscountPercent(
              product.harga,
              product.harga_coret
            );
            const mainPhoto = product.foto?.[0] || "/images/products/ac-daikin.svg";

            return (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className="group relative flex w-[210px] shrink-0 snap-start flex-col overflow-hidden rounded-xl bg-white p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:w-[224px]"
              >
                {/* Top Corner Ribbon / Spec Badge */}
                {showRankBadge ? (
                  <div className="absolute left-2.5 top-2.5 z-10 rounded-b-lg bg-[#F59E0B] px-2 py-1 text-center leading-none text-[#0F1E2E] shadow-sm">
                    <span className="block text-[9px] font-bold">TOP</span>
                    <span className="block text-xs font-extrabold">#{index + 1}</span>
                  </div>
                ) : (
                  pkOrLiter && (
                    <span className="absolute left-2.5 top-2.5 z-10 rounded bg-[#0F1E2E] px-2 py-0.5 text-[10px] font-bold text-white">
                      {pkOrLiter}
                    </span>
                  )
                )}

                {isOutOfStock ? (
                  <span className="absolute right-2.5 top-2.5 z-10 rounded bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    Habis
                  </span>
                ) : (
                  discountPct > 0 && (
                    <span className="absolute right-2.5 top-2.5 z-10 rounded bg-red-600 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-sm">
                      -{discountPct}%
                    </span>
                  )
                )}

                {/* White Product Image Stage */}
                <div className="flex h-36 w-full items-center justify-center rounded-lg bg-white p-2">
                  <img
                    src={mainPhoto}
                    alt={product.nama}
                    className={cn(
                      "max-h-full max-w-full object-contain transition-all duration-300 ease-out group-hover:-translate-y-1 group-hover:scale-110 group-hover:drop-shadow-[0_10px_14px_rgba(15,30,46,0.16)] motion-reduce:transform-none",
                      isOutOfStock && "opacity-70"
                    )}
                  />
                </div>

                {/* Product Title */}
                <h3 className="mt-2 line-clamp-2 min-h-[2.3rem] text-xs font-bold leading-snug text-[#0F1E2E] group-hover:text-[#0056B3]">
                  {product.nama}
                </h3>

                {/* Meta spec */}
                <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-700">{product.merek}</span>
                  {dayaWatt && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Zap className="h-3 w-3 text-[#D97706]" />
                        {dayaWatt}
                      </span>
                    </>
                  )}
                </p>

                {/* Solid Price Pill + Bottom Operational Tag */}
                <div className="mt-auto pt-2.5">
                  {discountPct > 0 && product.harga_coret && (
                    <p className="mb-0.5 text-center text-[11px] font-medium text-slate-400 line-through tabular-nums">
                      {formatRupiah(product.harga_coret)}
                    </p>
                  )}
                  <div
                    className={cn(
                      "rounded-lg py-1.5 text-center text-sm font-extrabold tabular-nums text-white transition-colors",
                      isOutOfStock
                        ? "bg-slate-400"
                        : "bg-[#0056B3] group-hover:bg-[#004494]"
                    )}
                  >
                    {formatRupiah(product.harga)}
                  </div>

                  <div
                    className={cn(
                      "mt-1.5 flex items-center justify-center gap-1 rounded-md py-1 text-[10px] font-bold",
                      isAmber
                        ? "bg-amber-100 text-[#92400E]"
                        : "bg-emerald-50 text-[#0E9F6E]"
                    )}
                  >
                    <Wrench className="h-3 w-3 shrink-0" />
                    <span>
                      {isOutOfStock
                        ? "Stok Kosong"
                        : `Ready (${product.stok}) · Bisa + Pasang`}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollByCards(1)}
          aria-label={`Geser ${title} ke kanan`}
          className="absolute -right-2 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0F1E2E] shadow-md transition-transform hover:scale-105 sm:flex cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </section>
  );
}
