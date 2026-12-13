import React from "react";
import { getCategories, getProducts } from "@/lib/data-repository";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const [products, categories] = await Promise.all([
    getProducts({ includeInactive: true }),
    getCategories(),
  ]);

  return <AdminProductsClient products={products} categories={categories} />;
}
