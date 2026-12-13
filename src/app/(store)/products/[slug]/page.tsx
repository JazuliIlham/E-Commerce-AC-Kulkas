import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { STORE_CONFIG } from "@/config/store";
import { getAddons, getProductBySlug } from "@/lib/data-repository";
import { ProductDetailClient } from "@/components/store/ProductDetailClient";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    return { title: "Produk Tidak Ditemukan" };
  }

  return {
    title: product.nama,
    description: `${product.nama} bergaransi resmi di ${STORE_CONFIG.name}. Tersedia paket Unit Only atau Unit + Jasa Pasang teknisi internal untuk area Surabaya & Sidoarjo.`,
    openGraph: {
      title: `${product.nama} — ${STORE_CONFIG.name}`,
      description: product.deskripsi,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    notFound();
  }

  const addons = await getAddons({
    includeInactive: false,
    kelasProduk: product.kelas_produk,
  });

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const productUrl = `${siteUrl}/products/${product.slug}`;

  // F-307: Data terstruktur schema.org untuk SEO
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.nama,
    description: product.deskripsi,
    brand: {
      "@type": "Brand",
      name: product.merek,
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "IDR",
      price: product.harga,
      availability:
        product.stok > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      url: productUrl,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient
        product={product}
        addons={addons}
        productUrl={productUrl}
      />
    </>
  );
}
