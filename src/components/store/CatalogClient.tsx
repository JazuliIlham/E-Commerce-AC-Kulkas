"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronRight,
  Filter,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { Category, Product } from "@/types/database.types";
import { ProductCard } from "@/components/store/ProductCard";
import { Button, Input, Select } from "@/components/ui/primitives";

const PAGE_SIZE = 6;

export function CatalogClient({
  products,
  categories,
}: {
  products: Product[];
  categories: Category[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const kategori = searchParams.get("kategori") || "";
  const pk = searchParams.get("pk") || "";
  const liter = searchParams.get("liter") || "";
  const merek = searchParams.get("merek") || "";
  const hargaMin = searchParams.get("hargaMin") || "";
  const hargaMax = searchParams.get("hargaMax") || "";
  const q = searchParams.get("q") || "";
  const sort = searchParams.get("sort") || "terbaru";

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [searchInput, setSearchInput] = useState(q);
  const [minPriceDraft, setMinPriceDraft] = useState(hargaMin);
  const [maxPriceDraft, setMaxPriceDraft] = useState(hargaMax);

  const brands = useMemo(
    () => Array.from(new Set(products.map((p) => p.merek))).sort(),
    [products]
  );

  const pkOptions = ["0.5 PK", "1 PK", "1.5 PK", "2 PK"];

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key === "kategori" && value === "ac") {
      next.delete("liter");
    } else if (key === "kategori" && value === "kulkas") {
      next.delete("pk");
    }
    setVisibleCount(PAGE_SIZE);
    router.replace(`/products?${next.toString()}`, { scroll: false });
  }

  function applyPriceRange(e: React.FormEvent) {
    e.preventDefault();
    const next = new URLSearchParams(searchParams.toString());
    if (minPriceDraft.trim()) {
      next.set("hargaMin", minPriceDraft.trim());
    } else {
      next.delete("hargaMin");
    }
    if (maxPriceDraft.trim()) {
      next.set("hargaMax", maxPriceDraft.trim());
    } else {
      next.delete("hargaMax");
    }
    setVisibleCount(PAGE_SIZE);
    router.replace(`/products?${next.toString()}`, { scroll: false });
  }

  function resetAllFilters() {
    setSearchInput("");
    setMinPriceDraft("");
    setMaxPriceDraft("");
    setVisibleCount(PAGE_SIZE);
    router.replace("/products", { scroll: false });
  }

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (kategori) {
      list = list.filter((p) => p.category?.slug === kategori);
    }
    if (pk) {
      list = list.filter(
        (p) => String(p.specifications?.pk || "").toLowerCase() === pk.toLowerCase()
      );
    }
    if (liter) {
      list = list.filter((p) => {
        const val = Number(p.specifications?.kapasitas_liter || 0);
        if (!val) return false;
        if (liter === "lt-200") return val < 200;
        if (liter === "200-350") return val >= 200 && val <= 350;
        if (liter === "gt-350") return val > 350;
        return true;
      });
    }
    if (merek) {
      list = list.filter((p) => p.merek.toLowerCase() === merek.toLowerCase());
    }
    if (hargaMin) {
      const minVal = Number(hargaMin);
      if (minVal > 0) list = list.filter((p) => p.harga >= minVal);
    }
    if (hargaMax) {
      const maxVal = Number(hargaMax);
      if (maxVal > 0) list = list.filter((p) => p.harga <= maxVal);
    }
    if (q.trim()) {
      const needle = q.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.nama.toLowerCase().includes(needle) ||
          p.merek.toLowerCase().includes(needle)
      );
    }

    if (sort === "harga-asc") {
      list.sort((a, b) => a.harga - b.harga);
    } else if (sort === "harga-desc") {
      list.sort((a, b) => b.harga - a.harga);
    }

    return list;
  }, [products, kategori, pk, liter, merek, hargaMin, hargaMax, q, sort]);

  const displayedProducts = filteredProducts.slice(0, visibleCount);
  const hasActiveFilter = Boolean(
    kategori || pk || liter || merek || hargaMin || hargaMax || q
  );

  const FilterPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-[#0F1E2E]">
          <SlidersHorizontal className="h-4 w-4 text-[#0066CC]" />
          Filter Produk
        </h2>
        {hasActiveFilter && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-xs font-semibold text-[#0066CC] hover:underline cursor-pointer"
          >
            Hapus semua
          </button>
        )}
      </div>

      {/* Category */}
      <div>
        <p className="mb-2 text-xs font-bold text-[#0F1E2E]">Kategori</p>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => updateParam("kategori", "")}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              !kategori
                ? "border-[#0066CC] bg-[#0066CC] text-white"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
            }`}
          >
            Semua
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParam("kategori", cat.slug)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                kategori === cat.slug
                  ? "border-[#0066CC] bg-[#0066CC] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
              }`}
            >
              {cat.nama}
            </button>
          ))}
        </div>
      </div>

      {/* PK AC */}
      {(!kategori || kategori === "ac") && (
        <div className="border-t border-slate-100 pt-4">
          <p className="mb-2 text-xs font-bold text-[#0F1E2E]">
            Kapasitas PK (AC)
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {pkOptions.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => updateParam("pk", pk === item ? "" : item)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                  pk === item
                    ? "border-[#0066CC] bg-blue-50 font-bold text-[#0066CC]"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Liter Kulkas */}
      {(!kategori || kategori === "kulkas") && (
        <div className="border-t border-slate-100 pt-4">
          <label
            htmlFor="filter-liter"
            className="mb-2 block text-xs font-bold text-[#0F1E2E]"
          >
            Kapasitas Liter (Kulkas)
          </label>
          <Select
            id="filter-liter"
            value={liter}
            onChange={(e) => updateParam("liter", e.target.value)}
          >
            <option value="">Semua Kapasitas</option>
            <option value="lt-200">Di bawah 200 Liter</option>
            <option value="200-350">200 – 350 Liter</option>
            <option value="gt-350">Di atas 350 Liter</option>
          </Select>
        </div>
      )}

      {/* Brand */}
      <div className="border-t border-slate-100 pt-4">
        <p className="mb-2 text-xs font-bold text-[#0F1E2E]">Merek Resmi</p>
        <div className="flex flex-wrap gap-1.5">
          {brands.map((brand) => (
            <button
              key={brand}
              type="button"
              onClick={() => updateParam("merek", merek === brand ? "" : brand)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                merek === brand
                  ? "border-[#0066CC] bg-blue-50 font-bold text-[#0066CC]"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
              }`}
            >
              {brand}
            </button>
          ))}
        </div>
      </div>

      {/* Min - Max Price Filter (Polytron-style price range) */}
      <form
        onSubmit={applyPriceRange}
        className="border-t border-slate-100 pt-4"
      >
        <p className="mb-2 text-xs font-bold text-[#0F1E2E]">
          Rentang Harga (Rp)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min={0}
            step={100000}
            value={minPriceDraft}
            onChange={(e) => setMinPriceDraft(e.target.value)}
            placeholder="Min"
            className="h-9 px-2.5 text-xs"
            aria-label="Harga minimum"
          />
          <Input
            type="number"
            min={0}
            step={100000}
            value={maxPriceDraft}
            onChange={(e) => setMaxPriceDraft(e.target.value)}
            placeholder="Maks"
            className="h-9 px-2.5 text-xs"
            aria-label="Harga maksimum"
          />
        </div>
        <Button type="submit" size="sm" variant="secondary" className="mt-2.5 w-full">
          Terapkan Harga
        </Button>
      </form>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Breadcrumb + Clean Category Header Banner */}
      <div className="rounded-2xl border border-[#DBE3EC] bg-white px-6 py-5">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-[#0066CC]">
            Beranda
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-semibold text-[#0F1E2E]">
            {kategori === "ac"
              ? "AC Split & Inverter"
              : kategori === "kulkas"
                ? "Kulkas"
                : "Katalog Produk"}
          </span>
        </nav>

        <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#0F1E2E] sm:text-3xl">
              {kategori === "ac"
                ? "Katalog AC Split & Inverter + Jasa Pasang"
                : kategori === "kulkas"
                  ? "Katalog Kulkas Resmi 1–2 Pintu & Side-by-Side"
                  : "Katalog AC & Kulkas Resmi"}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Menampilkan {filteredProducts.length} unit resmi. Pilih paket Unit Only atau langsung pasang teknisi toko.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateParam("q", searchInput);
              }}
              className="relative flex-1 sm:w-56 sm:flex-initial"
            >
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
              <Input
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (e.target.value === "") updateParam("q", "");
                }}
                placeholder="Cari model / merek..."
                className="pl-9"
                aria-label="Cari produk berdasarkan nama atau merek"
              />
            </form>

            <Select
              aria-label="Urutkan produk"
              value={sort}
              onChange={(e) => updateParam("sort", e.target.value)}
              className="w-44"
            >
              <option value="terbaru">Urutkan: Terbaru</option>
              <option value="harga-asc">Harga Terendah</option>
              <option value="harga-desc">Harga Tertinggi</option>
            </Select>

            <Button
              type="button"
              variant="outline"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="lg:hidden"
            >
              <Filter className="h-4 w-4" />
              Filter
            </Button>
          </div>
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="mt-4 rounded-2xl border border-[#DBE3EC] bg-white p-4 lg:hidden">
          <div className="mb-2 flex justify-end">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              aria-label="Tutup filter"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {FilterPanel}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-32 rounded-2xl border border-[#DBE3EC] bg-white p-5">
            {FilterPanel}
          </div>
        </aside>

        <div className="lg:col-span-9">
          {displayedProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-base font-bold text-[#0F1E2E]">
                Tidak ada produk yang cocok dengan filter saat ini
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Coba longgarkan pilihan PK, merek, atau rentang harga.
              </p>
              <Button onClick={resetAllFilters} className="mt-4" size="sm">
                Hapus Semua Filter
              </Button>
            </div>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {displayedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {visibleCount < filteredProducts.length && (
                <div className="mt-8 flex justify-center">
                  <Button
                    variant="outline"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  >
                    Muat Lebih Banyak ({filteredProducts.length - visibleCount} lagi)
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
