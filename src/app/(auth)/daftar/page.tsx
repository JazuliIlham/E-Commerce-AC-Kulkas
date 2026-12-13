import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCustomerSession } from "@/lib/customer-auth";
import { CustomerRegisterForm } from "@/components/store/CustomerAuthForms";

export const metadata: Metadata = {
  title: "Daftar Akun Pembeli",
};

export const dynamic = "force-dynamic";

export default async function CustomerRegisterPage() {
  const session = await getCustomerSession();
  if (session) {
    redirect("/akun/pesanan");
  }

  return <CustomerRegisterForm />;
}
