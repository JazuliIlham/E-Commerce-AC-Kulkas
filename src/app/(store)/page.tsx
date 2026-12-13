import React from "react";
import Link from "next/link";
import { CalendarCheck, ShieldCheck, TicketPercent, Truck, Wrench } from "lucide-react";
import { SHIPPING_ZONES, STORE_CONFIG } from "@/config/store";
import { getProducts, getServiceAreas } from "@/lib/data-repository";
import { hasProductPromo } from "@/lib/discounts";
import { formatRupiah } from "@/lib/utils";
import { HomeHeroTools } from "@/components/store/HomeHeroTools";
import { ProductShowcaseShelf } from "@/components/store/ProductShowcaseShelf";

export const revalidate = 60;

export default async function HomePage() {
  const [allProducts, areas] = await Promise.all([
    getProducts({ includeInactive: false }),
    getServiceAreas(false),
  ]);

  const acProducts = allProducts.filter((p) => p.category?.slug === "ac");
  const kulkasProducts = allProducts.filter((p) => p.category?.slug === "kulkas");
  const promoProducts = allProducts.filter((p) => hasProductPromo(p));
  const topProducts = [
    ...allProducts.filter((p) => p.unggulan && p.stok > 0),
    ...allProducts.filter((p) => !p.unggulan && p.stok > 0),
  ];

  const quickChips = [
    { label: "Semua Produk", href: "/products" },
    { label: "AC 0.5 PK", href: "/products?kategori=ac&pk=0.5%20PK" },
    { label: "AC 1 PK", href: "/products?kategori=ac&pk=1%20PK" },
    { label: "AC 1.5 PK", href: "/products?kategori=ac&pk=1.5%20PK" },
    { label: "Kulkas < 200L", href: "/products?kategori=kulkas&liter=lt-200" },
    { label: "Kulkas 200–350L", href: "/products?kategori=kulkas&liter=200-350" },
    { label: "Side-by-Side > 350L", href: "/products?kategori=kulkas&liter=gt-350" },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Showroom Header & Area/PK Helper */}
      <section className="overflow-hidden rounded-2xl border border-[#DBE3EC] bg-white shadow-sm">
        <div className="grid items-center gap-6 p-6 lg:grid-cols-12 lg:p-8">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0056B3]">
              <Truck className="h-3.5 w-3.5" />
              Kurir &amp; Teknisi Toko · {STORE_CONFIG.cityCoverageLabel}
            </div>

            <h1 className="mt-3.5 max-w-2xl text-2xl font-extrabold leading-tight tracking-tight text-[#0F1E2E] sm:text-4xl">
              AC &amp; Kulkas Resmi Sekaligus Jasa Pasang Terjadwal
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Pilih unit sesuai PK atau kapasitas liter, tentukan paket{" "}
              <strong className="text-[#0F1E2E]">Unit Only</strong> atau{" "}
              <strong className="text-[#0F1E2E]">Unit + Pasang</strong>, atur jadwal kirim H+1 s/d H+7, dan bayar aman tanpa daftar akun.
            </p>

            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/products"
                className="inline-flex h-11 items-center justify-center rounded-xl bg-[#0056B3] px-5 text-sm font-bold text-white transition-colors hover:bg-[#004494]"
              >
                Jelajahi Semua Produk
              </Link>
              <Link
                href="/products?kategori=ac"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-bold text-[#0F1E2E] transition-colors hover:bg-slate-50"
              >
                Paket AC + Pasang
              </Link>
            </div>

            <div className="mt-6 grid max-w-xl grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
              <div className="flex items-start gap-2 text-xs">
                <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-[#0E9F6E]" />
                <div>
                  <p className="font-bold text-[#0F1E2E]">Teknisi Resmi Toko</p>
                  <p className="text-slate-500">Garansi pasang 30 hari</p>
                </div>
              </div>
              <div className="flex items-start gap-2 text-xs">
                <CalendarCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0056B3]" />
                <div>
                  <p className="font-bold text-[#0F1E2E]">Jadwal Pasti</p>
                  <p className="text-slate-500">Cut-off 15.00 WIB</p>
                </div>
              </div>
              <div className="flex items-start gap-2 text-xs">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0E9F6E]" />
                <div>
                  <p className="font-bold text-[#0F1E2E]">Ongkir dari Sukodono</p>
                  <p className="text-slate-500">
                    Sukodono {formatRupiah(SHIPPING_ZONES.SUKODONO.flatRate)} · Sda{" "}
                    {formatRupiah(SHIPPING_ZONES.SIDOARJO.flatRate)} · Sby{" "}
                    {formatRupiah(SHIPPING_ZONES.SURABAYA.flatRate)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5" id="cek-area">
            <HomeHeroTools areas={areas} />
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto border-t border-slate-100 bg-[#F6F8FA] px-6 py-3">
          <span className="shrink-0 text-xs font-bold text-slate-500">
            Pintasan Cepat:
          </span>
          {quickChips.map((chip) => (
            <Link
              key={chip.href}
              href={chip.href}
              className="shrink-0 rounded-full border border-[#DBE3EC] bg-white px-3.5 py-1 text-xs font-semibold text-[#0F1E2E] transition-colors hover:border-[#0056B3] hover:text-[#0056B3]"
            >
              {chip.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Voucher Promo Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-xs">
        <div className="flex items-center gap-2.5 text-[#0F1E2E]">
          <TicketPercent className="h-5 w-5 shrink-0 text-[#0E9F6E]" />
          <span>
            <strong>Promo Checkout &amp; Bundling:</strong> Hemat jasa pasang{" "}
            <strong className="text-[#0E9F6E]">Rp 50.000</strong> saat beli unit + pasang · Pakai kode{" "}
            <code className="font-mono-tech rounded bg-white px-1.5 py-0.5 font-bold text-[#0056B3]">
              JAZULI50
            </code>{" "}
            (potongan Rp 50rb) atau{" "}
            <code className="font-mono-tech rounded bg-white px-1.5 py-0.5 font-bold text-[#0056B3]">
              KOSHEMAT
            </code>{" "}
            (diskon 5% min. 2 unit).
          </span>
        </div>
        <Link
          href="/products"
          className="font-bold text-[#0E9F6E] hover:underline"
        >
          Belanja Sekarang
        </Link>
      </div>

      {/* Super Deal Promo Shelf */}
      {promoProducts.length > 0 && (
        <ProductShowcaseShelf
          title="SUPER DEAL — HARGA SPESIAL MINGGU INI"
          subtitle="Potongan harga langsung + bisa digabung diskon bundling pasang"
          viewAllHref="/products"
          products={promoProducts}
          variant="amber"
        />
      )}

      {/* Shelf 1: Cobalt Blue Framed Showcase (AC Split & Inverter) */}
      <ProductShowcaseShelf
        title="PAKET SIAP PASANG — AC SPLIT & INVERTER"
        subtitle="Pilih unit saja atau tambah paket teknisi internal + material pipa 3m"
        viewAllHref="/products?kategori=ac"
        products={acProducts}
        variant="blue"
      />

      {/* Shelf 2: Amber Gold Framed Showcase (Produk Terlaris & Pilihan) */}
      <ProductShowcaseShelf
        title="PRODUK TERLARIS"
        subtitle="Unit AC & Kulkas paling banyak dipilih pelanggan Surabaya & Sidoarjo"
        viewAllHref="/products"
        products={topProducts}
        variant="amber"
        showRankBadge
      />

      {/* Shelf 3: Cobalt Blue Framed Showcase (Kulkas Hemat Listrik) */}
      <ProductShowcaseShelf
        title="KOLEKSI KULKAS RESMI HEMAT LISTRIK"
        subtitle="Dikirim aman posisi tegak oleh kurir toko, tersedia jasa penempatan"
        viewAllHref="/products?kategori=kulkas"
        products={kulkasProducts}
        variant="blue"
      />
    </div>
  );
}
