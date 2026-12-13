import React from "react";
import { getAddons } from "@/lib/data-repository";
import { AdminAddonsClient } from "@/components/admin/AdminAddonsClient";

export const dynamic = "force-dynamic";

export default async function AdminAddonsPage() {
  const addons = await getAddons({ includeInactive: true });
  return <AdminAddonsClient addons={addons} />;
}
