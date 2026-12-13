import React from "react";
import type { Metadata } from "next";
import { STORE_CONFIG } from "@/config/store";
import { getCustomerSession } from "@/lib/customer-auth";
import { getDeliveryDateCounts, getServiceAreas } from "@/lib/data-repository";
import { getMidtransSnapScriptUrl, isMidtransConfigured } from "@/lib/payment";
import {
  getAvailableDeliveryDates,
  getWibClock,
  isCutoffPassedWib,
} from "@/lib/shipping";
import { CheckoutClient } from "@/components/store/CheckoutClient";

export const metadata: Metadata = {
  title: "Checkout Pesanan",
  description:
    "Checkout cepat tanpa akun atau dengan akun pembeli, lengkap dengan pengecekan jangkauan Surabaya & Sidoarjo.",
};

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const now = new Date();
  const [serviceAreas, deliveryDates, wibClock, customer, dateCounts] =
    await Promise.all([
      getServiceAreas(false),
      Promise.resolve(getAvailableDeliveryDates(now)),
      Promise.resolve(getWibClock(now)),
      getCustomerSession(),
      getDeliveryDateCounts(),
    ]);

  const cutoffPassed = isCutoffPassedWib(now);
  const pad = (n: number) => String(n).padStart(2, "0");
  const wibTimeLabel = `${pad(wibClock.hour)}:${pad(wibClock.minute)}`;

  return (
    <CheckoutClient
      serviceAreas={serviceAreas}
      deliveryDates={deliveryDates}
      cutoffPassed={cutoffPassed}
      wibTimeLabel={wibTimeLabel}
      dateCounts={dateCounts}
      maxDailyDeliveries={STORE_CONFIG.maxDailyDeliveries}
      midtransClientKey={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || ""}
      midtransSnapUrl={getMidtransSnapScriptUrl()}
      isMidtransLive={isMidtransConfigured()}
      customer={customer}
    />
  );
}
