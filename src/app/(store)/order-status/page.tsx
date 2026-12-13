"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { PackageSearch } from "lucide-react";
import { Button, Input } from "@/components/ui/primitives";

export default function OrderLookupPage() {
  const router = useRouter();
  const [invoice, setInvoice] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = invoice.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/order-status/${encodeURIComponent(cleaned)}`);
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-14">
      <div className="rounded-2xl border border-[#DBE3EC] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#0066CC]">
          <PackageSearch className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-extrabold text-[#0F1E2E] sm:text-2xl">
          Lacak Status Pesanan
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Masukkan nomor invoice yang Anda terima saat checkout atau melalui WhatsApp konfirmasi.
        </p>

        <form onSubmit={handleSearch} className="mt-5 space-y-3">
          <Input
            value={invoice}
            onChange={(e) => setInvoice(e.target.value)}
            placeholder="Contoh: JZL-20261208-K8M4P2"
            className="font-mono-tech uppercase"
            aria-label="Nomor Invoice"
            required
          />
          <Button type="submit" size="lg" className="w-full">
            Cek Status Pesanan
          </Button>
        </form>
      </div>
    </div>
  );
}
