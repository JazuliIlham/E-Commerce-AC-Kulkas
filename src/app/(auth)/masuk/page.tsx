import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCustomerSession } from "@/lib/customer-auth";
import { CustomerLoginForm } from "@/components/store/CustomerAuthForms";

export const metadata: Metadata = {
  title: "Masuk Akun Pembeli",
};

export const dynamic = "force-dynamic";

export default async function CustomerLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const session = await getCustomerSession();
  if (session) {
    redirect("/akun/pesanan");
  }

  const sp = await searchParams;
  const safeRedirect =
    sp.redirect && sp.redirect.startsWith("/") && !sp.redirect.startsWith("/admin")
      ? sp.redirect
      : "/akun/pesanan";

  return <CustomerLoginForm redirectTo={safeRedirect} />;
}
