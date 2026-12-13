import React from "react";
import { getAllOrdersAdmin, getWhatsappLogsAdmin } from "@/lib/data-repository";
import { AdminOrdersClient } from "@/components/admin/AdminOrdersClient";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ tanggal?: string }>;
}) {
  const sp = await searchParams;
  const [orders, whatsappLogs] = await Promise.all([
    getAllOrdersAdmin(),
    getWhatsappLogsAdmin(),
  ]);

  return (
    <AdminOrdersClient
      orders={orders}
      whatsappLogs={whatsappLogs}
      initialDateFilter={sp.tanggal || ""}
    />
  );
}
