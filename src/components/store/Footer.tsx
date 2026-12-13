import React from "react";
import Link from "next/link";
import {
  CalendarCheck,
  CreditCard,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Truck,
  Wrench,
} from "lucide-react";
import {
  RETURN_AND_WARRANTY_POLICY,
  SHIPPING_ZONES,
  STORE_CONFIG,
} from "@/config/store";
import { buildWhatsappLink, formatRupiah } from "@/lib/utils";

export function Footer() {
  const waHref = buildWhatsappLink(
    `Halo ${STORE_CONFIG.name}, saya butuh bantuan terkait produk/pengiriman.`
  );

  const paymentMethods = [
    "BCA VA",
    "Mandiri VA",
    "BNI VA",
    "BRI VA",
    "QRIS",
    "Kartu Kredit (Cicilan)",
    "PayLater",
  ];

  return (
    <footer className="mt-14 border-t border-[#DBE3EC] bg-white text-[#0F1E2E] print:hidden">
      {/* Sub-navigation bar */}
      <div className="border-b border-slate-200 bg-[#F6F8FA]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3 text-xs font-semibold text-slate-600 sm:px-6 lg:px-8">
          <Link href="/products" className="hover:text-[#0066CC]">
            Katalog AC &amp; Kulkas
          </Link>
          <Link href="/products?kategori=ac" className="hover:text-[#0066CC]">
            Paket Unit + Pasang
          </Link>
          <Link href="/order-status" className="hover:text-[#0066CC]">
            Cek Status Invoice
          </Link>
          <Link href="/#cek-area" className="hover:text-[#0066CC]">
            Area Jangkauan Surabaya &amp; Sidoarjo
          </Link>
        </div>
      </div>

      {/* Multi-column Storefront Info */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <img
                src="/images/logo-jazuli.png"
                alt={`Logo ${STORE_CONFIG.name}`}
                className="h-9 w-9 rounded-lg border border-slate-200 object-cover"
              />
              <h3 className="text-sm font-extrabold text-[#0F1E2E]">
                {STORE_CONFIG.name}
              </h3>
            </div>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>
                <Link href="/products?kategori=ac" className="hover:text-[#0066CC]">
                  AC Split &amp; Inverter Resmi
                </Link>
              </li>
              <li>
                <Link href="/products?kategori=kulkas" className="hover:text-[#0066CC]">
                  Kulkas 1–2 Pintu &amp; Side-by-Side
                </Link>
              </li>
              <li>
                <Link href="/order-status" className="hover:text-[#0066CC]">
                  Lacak Status Pengiriman
                </Link>
              </li>
              <li className="pt-1 text-[11px] leading-relaxed text-slate-500">
                {RETURN_AND_WARRANTY_POLICY.returnPolicy}
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-extrabold text-[#0F1E2E]">
              Panduan Belanja &amp; Kurir
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li>Belanja langsung tanpa daftar akun</li>
              <li>
                {SHIPPING_ZONES.SUKODONO.label}:{" "}
                <strong className="text-[#0F1E2E]">
                  {formatRupiah(SHIPPING_ZONES.SUKODONO.flatRate)}
                </strong>
              </li>
              <li>
                {SHIPPING_ZONES.SIDOARJO.label}:{" "}
                <strong className="text-[#0F1E2E]">
                  {formatRupiah(SHIPPING_ZONES.SIDOARJO.flatRate)}
                </strong>{" "}
                (Waru, Taman, Gedangan, Buduran, Sidoarjo Kota)
              </li>
              <li>
                {SHIPPING_ZONES.SURABAYA.label}:{" "}
                <strong className="text-[#0F1E2E]">
                  {formatRupiah(SHIPPING_ZONES.SURABAYA.flatRate)}
                </strong>{" "}
                (Pusat, Timur, Barat, Utara, Selatan)
              </li>
              <li>Jadwal kirim H+1 s/d H+7 (cut-off 15.00 WIB)</li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-extrabold text-[#0F1E2E]">
              Customer Support
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0066CC]" />
                <span>{STORE_CONFIG.address}</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#0066CC]" />
                <a
                  href={`mailto:${STORE_CONFIG.email}`}
                  className="hover:text-[#0066CC] hover:underline"
                >
                  {STORE_CONFIG.email}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[#0066CC]" />
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#0F1E2E] hover:text-[#0066CC] hover:underline"
                >
                  {STORE_CONFIG.whatsappDisplay}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[#0E9F6E]" />
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#0E9F6E] hover:underline"
                >
                  Chat WhatsApp Resmi Toko
                </a>
              </li>
              <li>{STORE_CONFIG.operationalHours}</li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-extrabold text-[#0F1E2E]">
              Metode Pembayaran (Midtrans)
            </h4>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {paymentMethods.map((method) => (
                <span
                  key={method}
                  className="rounded-md border border-slate-200 bg-[#F6F8FA] px-2.5 py-1 text-[11px] font-semibold text-[#0F1E2E]"
                >
                  {method}
                </span>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-slate-500">
              Pembayaran penuh di muka (tanpa COD). Pengiriman dilakukan oleh kurir dan teknisi internal toko.
            </p>
          </div>
        </div>

        {/* Bottom Trust Strip */}
        <div className="mt-10 grid grid-cols-2 gap-4 border-t border-slate-200 pt-8 sm:grid-cols-4">
          <div className="flex items-center gap-2.5 text-xs">
            <Truck className="h-5 w-5 shrink-0 text-[#0066CC]" />
            <span className="font-semibold text-slate-700">Kurir Toko Sendiri</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs">
            <Wrench className="h-5 w-5 shrink-0 text-[#0E9F6E]" />
            <span className="font-semibold text-slate-700">Teknisi Berpengalaman</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs">
            <CalendarCheck className="h-5 w-5 shrink-0 text-[#0066CC]" />
            <span className="font-semibold text-slate-700">Tanggal Kirim Pasti</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs">
            <CreditCard className="h-5 w-5 shrink-0 text-[#0E9F6E]" />
            <span className="font-semibold text-slate-700">Transaksi Midtrans Aman</span>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-5 text-[11px] text-slate-500">
          <span>
            © {new Date().getFullYear()} {STORE_CONFIG.name}. Semua unit bergaransi resmi pabrik.
          </span>
          <span className="flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0E9F6E]" />
            Garansi Jasa Pasang 30 Hari
          </span>
        </div>
      </div>
    </footer>
  );
}
