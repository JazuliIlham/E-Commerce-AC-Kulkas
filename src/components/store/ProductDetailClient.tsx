"use client";

import React, { useState } from "react";
import {
  Check,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  ShoppingCart,
  Wrench,
} from "lucide-react";
import { RETURN_AND_WARRANTY_POLICY, STORE_CONFIG } from "@/config/store";
import {
  getEffectiveAddonPrice,
  getProductDiscountPercent,
} from "@/lib/discounts";
import { useCartStore } from "@/store/useCartStore";
import { buildWhatsappLink, cn, formatRupiah } from "@/lib/utils";
import { formatSpecLabel, formatSpecValue } from "@/types/specs";
import type { Addon, Product } from "@/types/database.types";
import { Badge, Button } from "@/components/ui/primitives";

export function ProductDetailClient({
  product,
  addons,
  productUrl,
}: {
  product: Product;
  addons: Addon[];
  productUrl: string;
}) {
  const { addItem } = useCartStore();
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [selectedAddonId, setSelectedAddonId] = useState<string | null>(
    addons[0]?.id ?? null
  );
  const [qty, setQty] = useState(1);

  const photos =
    product.foto && product.foto.length > 0
      ? product.foto
      : ["/images/products/ac-daikin.svg"];

  const selectedAddon = addons.find((a) => a.id === selectedAddonId) ?? null;
  const selectedAddonPricing = selectedAddon
    ? getEffectiveAddonPrice(selectedAddon)
    : null;
  const effectiveAddonPrice = selectedAddonPricing?.finalPrice ?? 0;
  const productDiscountPct = getProductDiscountPercent(
    product.harga,
    product.harga_coret
  );
  const totalPerUnit = product.harga + effectiveAddonPrice;
  const totalPrice = totalPerUnit * qty;
  const isOutOfStock = product.stok <= 0;

  const specEntries = Object.entries(product.specifications || {});

  const waHref = buildWhatsappLink(
    `Halo ${STORE_CONFIG.name}, saya ingin bertanya tentang produk:\n${product.nama}\n${productUrl}`
  );

  function handleAddToCart() {
    if (isOutOfStock) return;
    addItem({
      productId: product.id,
      productSlug: product.slug,
      productName: product.nama,
      productImage: photos[0],
      unitPrice: product.harga,
      maxStock: product.stok,
      addonId: selectedAddon?.id ?? null,
      addonName: selectedAddon?.nama ?? null,
      addonPrice: effectiveAddonPrice,
      qty,
    });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Gallery & Specs */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-[#DBE3EC] bg-white p-5">
            <div className="group relative aspect-[16/10] w-full rounded-xl bg-white p-4">
              <img
                src={photos[activePhotoIdx] || photos[0]}
                alt={product.nama}
                className={`h-full w-full object-contain transition-all duration-300 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.08] group-hover:drop-shadow-[0_14px_20px_rgba(15,30,46,0.18)] motion-reduce:transform-none ${isOutOfStock ? "opacity-80" : ""}`}
              />
              {isOutOfStock && (
                <div className="absolute right-3 top-3">
                  <span className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm">
                    Stok Habis
                  </span>
                </div>
              )}
            </div>

            {photos.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {photos.map((photo, idx) => (
                  <button
                    key={photo + idx}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    className={cn(
                      "h-16 w-20 shrink-0 rounded-lg border bg-[#F6F8FA] p-1",
                      activePhotoIdx === idx
                        ? "border-[#0066CC] ring-1 ring-[#0066CC]"
                        : "border-slate-200"
                    )}
                  >
                    <img
                      src={photo}
                      alt={`${product.nama} foto ${idx + 1}`}
                      className="h-full w-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <section className="rounded-2xl border border-[#DBE3EC] bg-white p-6">
            <h2 className="text-base font-bold text-[#0F1E2E]">
              Deskripsi Produk
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              {product.deskripsi}
            </p>
          </section>

          {/* Auto-rendered JSONB Spec Table (F-302) */}
          <section className="rounded-2xl border border-[#DBE3EC] bg-white p-6">
            <h2 className="text-base font-bold text-[#0F1E2E]">
              Spesifikasi Teknis
            </h2>
            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <tbody className="divide-y divide-slate-200">
                  <tr className="bg-[#F6F8FA]">
                    <th className="w-2/5 px-4 py-3 font-semibold text-slate-700">
                      Merek
                    </th>
                    <td className="px-4 py-3 font-medium text-[#0F1E2E]">
                      {product.merek}
                    </td>
                  </tr>
                  {specEntries.map(([key, val], idx) => (
                    <tr
                      key={key}
                      className={idx % 2 === 0 ? "bg-white" : "bg-[#F6F8FA]"}
                    >
                      <th className="w-2/5 px-4 py-3 font-semibold text-slate-700">
                        {formatSpecLabel(key)}
                      </th>
                      <td className="px-4 py-3 font-medium text-[#0F1E2E]">
                        {formatSpecValue(key, val)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Warranty & Policy Info (F-303, Sec 8.9) */}
          <section className="rounded-2xl border border-[#DBE3EC] bg-white p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0F1E2E]">
              <ShieldCheck className="h-5 w-5 text-[#0E9F6E]" />
              Garansi Resmi &amp; Pemasangan
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-[#F6F8FA] p-4">
                <p className="text-xs font-bold text-[#0F1E2E]">Garansi Unit</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {product.garansi}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <p className="text-xs font-bold text-[#0E9F6E]">
                  Garansi Jasa Pasang Toko
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {RETURN_AND_WARRANTY_POLICY.installationWarranty}
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              {RETURN_AND_WARRANTY_POLICY.extraInstallNotes}{" "}
              {RETURN_AND_WARRANTY_POLICY.returnPolicy}
            </p>
          </section>
        </div>

        {/* Right: Configurator (Unit Only vs Unit + Pasang) */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-[#DBE3EC] bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="blue">{product.category?.nama || "Elektronik"}</Badge>
              <Badge tone="neutral">{product.merek}</Badge>
              {isOutOfStock ? (
                <Badge tone="red">Stok Habis</Badge>
              ) : (
                <Badge tone="green">Tersedia: {product.stok} unit</Badge>
              )}
            </div>

            <h1 className="mt-3 text-xl font-extrabold leading-snug text-[#0F1E2E] sm:text-2xl">
              {product.nama}
            </h1>

            <div className="mt-4 rounded-xl bg-[#F6F8FA] p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-slate-500">
                  Harga Total Terpilih ({qty} unit)
                </p>
                {productDiscountPct > 0 && (
                  <Badge tone="red">Hemat {productDiscountPct}%</Badge>
                )}
              </div>
              {productDiscountPct > 0 && product.harga_coret && (
                <p className="mt-1 text-xs font-medium text-slate-400 line-through tabular-nums">
                  Harga normal unit: {formatRupiah(product.harga_coret)}
                </p>
              )}
              <p className="mt-0.5 text-2xl font-extrabold text-[#0F1E2E] tabular-nums sm:text-3xl">
                {formatRupiah(totalPrice)}
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                Unit {formatRupiah(product.harga)}
                {selectedAddon
                  ? ` + Jasa ${formatRupiah(effectiveAddonPrice)}${
                      selectedAddonPricing && selectedAddonPricing.bundleDiscount > 0
                        ? ` (Hemat Bundling ${formatRupiah(selectedAddonPricing.bundleDiscount)})`
                        : ""
                    }`
                  : " (Tanpa Jasa Pasang)"}
              </p>
            </div>

            {/* Selector Unit Only vs Unit + Pasang (F-304, F-305) */}
            <div className="mt-5">
              <p className="text-xs font-bold text-[#0F1E2E]">
                Pilih Paket Pembelian
              </p>
              <div className="mt-2.5 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedAddonId(null)}
                  className={cn(
                    "flex w-full items-start justify-between rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                    selectedAddonId === null
                      ? "border-[#0066CC] bg-blue-50/70 ring-1 ring-[#0066CC]"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  )}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <PackageCheck className="h-4 w-4 text-[#0066CC]" />
                      <span className="text-sm font-bold text-[#0F1E2E]">
                        Unit Only (Kirim Unit Saja)
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Dikirim oleh kurir toko langsung ke rumah Anda.
                    </p>
                  </div>
                  <div className="ml-3 shrink-0 text-right">
                    <span className="text-xs font-bold text-[#0F1E2E] tabular-nums">
                      +Rp 0
                    </span>
                    {selectedAddonId === null && (
                      <Check className="ml-auto mt-1 h-4 w-4 text-[#0066CC]" />
                    )}
                  </div>
                </button>

                {addons.map((addon) => {
                  const active = selectedAddonId === addon.id;
                  const pricing = getEffectiveAddonPrice(addon);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => setSelectedAddonId(addon.id)}
                      className={cn(
                        "flex w-full items-start justify-between rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                        active
                          ? "border-[#0E9F6E] bg-emerald-50/60 ring-1 ring-[#0E9F6E]"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      )}
                    >
                      <div className="pr-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Wrench className="h-4 w-4 shrink-0 text-[#0E9F6E]" />
                          <span className="text-sm font-bold text-[#0F1E2E]">
                            Unit + {addon.nama}
                          </span>
                          {pricing.bundleDiscount > 0 && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-[#0E9F6E]">
                              Diskon Bundling -{formatRupiah(pricing.bundleDiscount)}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {addon.deskripsi}
                        </p>
                      </div>
                      <div className="ml-2 shrink-0 text-right">
                        {pricing.bundleDiscount > 0 && (
                          <span className="block text-[11px] text-slate-400 line-through tabular-nums">
                            +{formatRupiah(pricing.originalPrice)}
                          </span>
                        )}
                        <span className="text-xs font-bold text-[#0E9F6E] tabular-nums">
                          +{formatRupiah(pricing.finalPrice)}
                        </span>
                        {active && (
                          <Check className="ml-auto mt-1 h-4 w-4 text-[#0E9F6E]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Tip: Anda dapat menambahkan produk ini dua kali dengan paket berbeda (mis. 1 Unit + Pasang dan 1 Unit Only) sebagai baris terpisah di keranjang.
              </p>
            </div>

            {/* Qty + Actions */}
            <div className="mt-5 flex items-center gap-3">
              <div className="flex items-center rounded-xl border border-slate-200 bg-[#F6F8FA]">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={isOutOfStock || qty <= 1}
                  className="h-11 w-10 text-base font-bold text-slate-700 disabled:opacity-40"
                  aria-label="Kurangi jumlah"
                >
                  -
                </button>
                <span className="w-8 text-center text-sm font-bold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQty((q) => Math.min(Math.max(1, product.stok), q + 1))
                  }
                  disabled={isOutOfStock || qty >= product.stok}
                  className="h-11 w-10 text-base font-bold text-slate-700 disabled:opacity-40"
                  aria-label="Tambah jumlah"
                >
                  +
                </button>
              </div>

              <Button
                type="button"
                size="lg"
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className="flex-1"
              >
                <ShoppingCart className="h-4 w-4" />
                {isOutOfStock ? "Stok Habis" : "Tambah ke Keranjang"}
              </Button>
            </div>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 text-sm font-semibold text-[#0E9F6E] transition-colors hover:bg-emerald-100"
            >
              <MessageCircle className="h-4 w-4" />
              Tanya Produk Ini via WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
