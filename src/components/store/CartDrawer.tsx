"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, Wrench, X } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";
import { formatRupiah } from "@/lib/utils";
import { Button } from "@/components/ui/primitives";

export function CartDrawer() {
  const [mounted, setMounted] = useState(false);
  const { items, isOpen, closeCart, updateQty, removeItem, subtotal, totalItems } =
    useCartStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !isOpen) return null;

  const count = totalItems();
  const estSubtotal = subtotal();

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F1E2E]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Keranjang Belanja"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#0066CC]" />
            <h2 className="text-base font-bold text-[#0F1E2E]">
              Keranjang Belanja ({count})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F1E2E]"
            aria-label="Tutup keranjang"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="text-sm font-semibold text-[#0F1E2E]">
                Keranjang Anda masih kosong
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Pilih unit AC atau kulkas terlebih dahulu, lalu tentukan opsi Unit Only atau Unit + Pasang.
              </p>
              <Link href="/products" onClick={closeCart} className="mt-5">
                <Button size="sm">Lihat Katalog Produk</Button>
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => {
                const lineUnitPrice = item.unitPrice + item.addonPrice;
                const lineSubtotal = lineUnitPrice * item.qty;

                return (
                  <li
                    key={item.cartKey}
                    className="rounded-xl border border-slate-200 bg-[#F6F8FA] p-3.5"
                  >
                    <div className="flex gap-3">
                      <img
                        src={item.productImage || "/images/products/ac-daikin.svg"}
                        alt={item.productName}
                        className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
                      />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/products/${item.productSlug}`}
                          onClick={closeCart}
                          className="line-clamp-2 text-sm font-semibold text-[#0F1E2E] hover:text-[#0066CC]"
                        >
                          {item.productName}
                        </Link>

                        <div className="mt-1 flex items-center gap-1.5 text-xs">
                          {item.addonName ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 font-medium text-[#0E9F6E]">
                              <Wrench className="h-3 w-3" />
                              {item.addonName} (+{formatRupiah(item.addonPrice)})
                            </span>
                          ) : (
                            <span className="inline-flex rounded-md bg-slate-200/70 px-2 py-0.5 font-medium text-slate-700">
                              Unit Only
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-200/80 pt-2.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQty(item.cartKey, item.qty - 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                          aria-label="Kurangi jumlah"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-bold tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.cartKey, item.qty + 1)}
                          disabled={item.qty >= item.maxStock}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                          aria-label="Tambah jumlah"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.cartKey)}
                          className="ml-1 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          aria-label="Hapus item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="text-sm font-bold text-[#0F1E2E] tabular-nums">
                          {formatRupiah(lineSubtotal)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Maks. stok {item.maxStock}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-slate-200 bg-white px-5 py-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Estimasi Subtotal</span>
              <span className="text-base font-bold text-[#0F1E2E] tabular-nums">
                {formatRupiah(estSubtotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Ongkir kurir toko dari Sukodono, Sidoarjo (mulai Rp 25rb Sukodono · Rp 50rb Sidoarjo · Rp 75rb Surabaya) dihitung saat checkout.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2">
              <Link href="/checkout" onClick={closeCart} className="w-full">
                <Button className="w-full" size="lg">
                  Lanjut ke Checkout Tanpa Akun
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
