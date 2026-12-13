import React from "react";
import { getVouchersAdmin } from "@/lib/data-repository";
import { AdminPromosClient } from "@/components/admin/AdminPromosClient";

export const dynamic = "force-dynamic";

export default async function AdminPromosPage() {
  const vouchers = await getVouchersAdmin();
  return <AdminPromosClient vouchers={vouchers} />;
}
