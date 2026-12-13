import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getPublicOrderByInvoice } from "@/lib/data-repository";
import { getMidtransSnapScriptUrl, isMidtransConfigured } from "@/lib/payment";
import { OrderStatusClient } from "@/components/store/OrderStatusClient";
import { Button } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Status Pesanan",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function OrderStatusDetailPage({
  params,
}: {
  params: Promise<{ invoice: string }>;
}) {
  const { invoice } = await params;
  const order = await getPublicOrderByInvoice(decodeURIComponent(invoice).trim());

  if (!order) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#DBE3EC] bg-white p-8">
          <h1 className="text-xl font-extrabold text-[#0F1E2E]">
            Invoice Tidak Ditemukan
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Periksa kembali nomor invoice Anda (contoh format: JZL-20261208-XXXXXX).
          </p>
          <Link href="/order-status" className="mt-5 inline-block">
            <Button>Cari Nomor Invoice Lain</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <OrderStatusClient
      order={order}
      isMidtransLive={isMidtransConfigured()}
      midtransClientKey={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || ""}
      midtransSnapUrl={getMidtransSnapScriptUrl()}
    />
  );
}
