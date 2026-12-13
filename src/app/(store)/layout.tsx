import React from "react";
import { getCustomerSession } from "@/lib/customer-auth";
import { Navbar } from "@/components/store/Navbar";
import { Footer } from "@/components/store/Footer";
import { CartDrawer } from "@/components/store/CartDrawer";
import { FloatingWhatsapp } from "@/components/store/FloatingWhatsapp";
import { CompareBarModal } from "@/components/store/CompareBarModal";

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const customer = await getCustomerSession();

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FA]">
      <Navbar customer={customer} />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartDrawer />
      <CompareBarModal />
      <FloatingWhatsapp />
    </div>
  );
}
