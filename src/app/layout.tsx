import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { STORE_CONFIG } from "@/config/store";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${STORE_CONFIG.name} — Toko AC & Kulkas + Jasa Pasang Surabaya & Sidoarjo`,
    template: `%s | ${STORE_CONFIG.name}`,
  },
  description:
    "Beli AC dan Kulkas bergaransi resmi sekaligus paket jasa pasang teknisi internal. Pengiriman kurir toko sendiri area Surabaya & Sidoarjo, pilih tanggal kirim sendiri, bayar aman tanpa perlu daftar akun.",
  icons: {
    icon: "/images/logo-jazuli.png",
    apple: "/images/logo-jazuli.png",
  },
  openGraph: {
    title: `${STORE_CONFIG.name} — Spesialis AC & Kulkas + Jasa Pasang`,
    description:
      "Unit AC & Kulkas resmi lengkap dengan paket jasa pasang teknisi toko dan jadwal kirim pasti di Surabaya & Sidoarjo.",
    locale: "id_ID",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#F6F8FA] text-[#0F1E2E] antialiased">
        {children}
      </body>
    </html>
  );
}
