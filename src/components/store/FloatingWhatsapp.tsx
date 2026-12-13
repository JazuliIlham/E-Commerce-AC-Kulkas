"use client";

import React from "react";
import { MessageCircle } from "lucide-react";
import { STORE_CONFIG } from "@/config/store";
import { buildWhatsappLink } from "@/lib/utils";

export function FloatingWhatsapp() {
  const href = buildWhatsappLink(
    `Halo ${STORE_CONFIG.name}, saya sedang melihat website dan ingin bertanya tentang produk AC / Kulkas.`
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat WhatsApp Toko"
      className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full bg-[#0E9F6E] px-4 py-3 text-xs font-bold text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#098259] print:hidden"
    >
      <MessageCircle className="h-4 w-4" />
      <span>Chat Toko</span>
    </a>
  );
}
