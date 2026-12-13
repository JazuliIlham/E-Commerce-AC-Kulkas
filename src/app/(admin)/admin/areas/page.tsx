import React from "react";
import { getServiceAreas } from "@/lib/data-repository";
import { AdminAreasClient } from "@/components/admin/AdminAreasClient";

export const dynamic = "force-dynamic";

export default async function AdminAreasPage() {
  const areas = await getServiceAreas(true);
  return <AdminAreasClient areas={areas} />;
}
