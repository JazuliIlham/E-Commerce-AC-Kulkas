import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/data-repository";
import { CatalogClient } from "@/components/store/CatalogClient";

export const metadata: Metadata = {
  title: "Katalog Produk AC & Kulkas",
  description:
    "Filter AC berdasarkan PK, daya watt, dan merek, serta kulkas berdasarkan kapasitas liter. Lengkap dengan opsi jasa pasang resmi.",
};

export const revalidate = 60;

export default async function ProductsPage() {
  const [products, categories] = await Promise.all([
    getProducts({ includeInactive: false }),
    getCategories(),
  ]);

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-slate-500">
          Memuat katalog produk...
        </div>
      }
    >
      <CatalogClient products={products} categories={categories} />
    </Suspense>
  );
}
