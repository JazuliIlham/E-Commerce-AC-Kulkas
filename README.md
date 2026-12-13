# Jazuli Elektronik — E-Commerce AC & Kulkas dengan Jasa Pasang

Aplikasi web e-commerce untuk **Jazuli Elektronik** (`Sukodono, Sidoarjo, Jawa Timur`) yang menjual unit **AC** dan **Kulkas** resmi sekaligus **paket jasa pasang teknisi internal** dalam satu alur belanja. Mendukung *guest checkout* maupun akun pembeli, penjadwalan kurir toko sendiri, pembayaran online **Midtrans Snap**, notifikasi WhatsApp otomatis **Fonnte**, serta dashboard admin operasional.

## Fitur Utama

### Storefront Pembeli
- **Beranda Etalase & Alat Bantu:** Rak carousel **Super Deal**, **AC Split & Inverter**, **Produk Terlaris**, dan **Kulkas Hemat Listrik**, lengkap dengan pengecekan kecamatan jangkauan dan kalkulator rekomendasi **PK AC** berdasarkan luas ruangan (`m²`).
- **Katalog & Perbandingan Produk (`/products`):** Filter teknis tersimpan di parameter URL (kategori, kapasitas PK AC, kapasitas liter kulkas, merek, rentang harga min–maks), pencarian, pengurutan, *Quick View*, dan fitur **Bandingkan** hingga 3 unit secara berdampingan.
- **Detail Produk (`/products/[slug]`):** Galeri foto, tabel spesifikasi teknis otomatis dari kolom JSONB, pemilih **Unit Only** vs **Unit + Pasang** (otomatis menampilkan diskon bundling paket pasang yang sesuai kelas produk), info garansi unit & pemasangan, tombol tanya WhatsApp otomatis, serta data terstruktur `schema.org`.
- **Keranjang Persisten:** Drawer keranjang tersimpan di `localStorage` dengan kunci unik `productId::addonId`, sehingga produk yang sama dengan opsi *Unit Only* dan *Unit + Pasang* tampil sebagai baris terpisah.
- **Checkout & Penjadwalan Kurir Toko (`/checkout`):**
  - Validasi form dengan Zod di klien dan server.
  - Pengecekan area layanan terpusat di [src/config/store.ts](src/config/store.ts) dan tabel `service_areas`:
    - **Sukodono (Area Toko):** `Rp 25.000`
    - **Sidoarjo Lainnya** (Waru, Taman, Gedangan, Buduran, Sidoarjo Kota): `Rp 50.000`
    - **Surabaya** (Pusat, Timur, Barat, Utara, Selatan): `Rp 75.000`
  - Pemilih tanggal kirim `H+1` s/d `H+7` dengan aturan *cut-off* `15.00 WIB` waktu server (`lib/shipping.ts`) dan kuota harian kurir/teknisi.
  - Dukungan kode voucher promo (mis. `JAZULI50` dan `KOSHEMAT`) yang divalidasi ulang di server.
- **Status Pesanan & Cetak Nota (`/order-status/[invoice]`):** Linimasa status (`Menunggu Bayar → Dibayar → Diproses → Dikirim → Selesai`), proteksi privasi data pembeli, tombol lanjut pembayaran, kontak WhatsApp dengan invoice terisi otomatis, serta tombol **Cetak Nota / PDF**.
- **Akun Pembeli (`/masuk`, `/daftar`, `/akun/pesanan`):** Login & pendaftaran opsional untuk pembeli (*role* `customer` terisolasi dari admin), riwayat pesanan pribadi, dan penyimpanan profil/alamat untuk *autofill* saat checkout.

### Dashboard Admin (`/admin/*`)
- **Autentikasi Terisolasi (`/login`):** Login dua tab (`Pembeli` | `Admin`), proteksi rute melalui `middleware.ts`, serta pemeriksaan peran admin pada setiap Server Action dan RLS Supabase.
- **Ringkasan Operasional (`/admin`):** Kartu omzet terbayar (hari ini, 7 hari terakhir, bulan ini), jadwal kirim & pasang hari ini, dan peringatan stok menipis.
- **Manajemen Produk (`/admin/products`):** Pencarian, edit stok cepat (*inline*), tambah/edit produk dengan **SpecJsonBuilder** (atribut dinamis JSONB + template per kategori), harga jual & harga coret promo, unggah foto ke Supabase Storage, serta arsip produk.
- **Paket Jasa Pasang (`/admin/addons`):** CRUD paket jasa pasang terikat kelas produk (`ac-05-1pk`, `ac-15-2pk`, `kulkas-standar`, `kulkas-besar`) beserta nominal diskon bundling.
- **Promo & Voucher (`/admin/promos`):** CRUD kode voucher nominal/persentase beserta minimal belanja, minimal unit, kuota klaim, dan tanggal berlaku.
- **Area & Ongkir (`/admin/areas`):** Pengelolaan kecamatan jangkauan dan tarif ongkir flat kurir toko.
- **Manajemen Pesanan (`/admin/orders`):** Filter tanggal kirim & status, detail pesanan + catatan teknisi, transisi status berurutan dengan jejak audit, pembatalan manual dengan alasan (melepas stok kembali), tombol **Sinkron Status Midtrans**, ekspor CSV, cetak nota, serta log & coba ulang notifikasi WhatsApp Fonnte.

### Pembayaran, Stok & Webhook
- Pembuatan pesanan dan pencadangan stok (`create_order_with_stock_reservation`) berjalan dalam transaksi PostgreSQL dengan penguncian baris (`FOR UPDATE`) untuk mencegah *overselling*.
- Endpoint webhook publik `/api/webhooks/payment` memverifikasi signature `SHA512` Midtrans, bersifat idempoten (`payment_events`), memakai Service Role client hanya di server, serta memicu notifikasi WhatsApp non-blocking ke admin dan pembeli.

## Arsitektur & Teknologi

- **Framework:** Next.js 15 (App Router) + TypeScript
- **Styling:** Tailwind CSS v4 + Lucide Icons
- **Backend & Database:** Supabase (PostgreSQL, Auth, Storage, Row Level Security) + Mode Demo Lokal otomatis (`.demo-data.json`) jika variabel environment belum diisi
- **State & Validasi:** Zustand (`persist`) & Zod
- **Integrasi:** Midtrans Snap (VA, QRIS, Kartu Kredit, PayLater) & Fonnte WhatsApp Gateway

## Struktur Direktori Ringkas

```text
├── src/
│   ├── actions/             # Server Actions (checkout, products, addons, promos, areas, orders, auth)
│   ├── app/
│   │   ├── (auth)/          # /masuk, /daftar, /login
│   │   ├── (store)/         # /, /products, /products/[slug], /checkout, /order-status, /akun/pesanan
│   │   ├── (admin)/admin/   # /admin, /admin/products, /admin/addons, /admin/promos, /admin/areas, /admin/orders
│   │   └── api/webhooks/payment/route.ts
│   ├── components/          # Komponen UI store, admin, dan primitives
│   ├── config/store.ts      # Konfigurasi toko, kontak WA, zona & tarif ongkir awal
│   ├── lib/                 # shipping.ts, discounts.ts, payment.ts, whatsapp.ts, supabase/*, data-repository.ts
│   ├── schemas/             # Validasi Zod (checkout & product/addon)
│   ├── store/               # useCartStore.ts & useCompareStore.ts
│   ├── types/               # database.types.ts & specs.ts
│   └── middleware.ts        # Proteksi rute /admin/*
├── supabase/migrations/
│   ├── 001_initial_schema.sql
│   ├── 002_seed_data.sql
│   ├── 003_customer_accounts.sql
│   └── 004_discounts_and_vouchers.sql
├── public/images/           # Logo toko & aset foto produk
└── .env.example             # Template variabel lingkungan
```

## Menjalankan Proyek Secara Lokal

1. **Instalasi dependensi:**
   ```powershell
   npm install
   ```

2. **Siapkan environment:**
   Salin `.env.example` menjadi `.env.local`. Tanpa mengisi kunci asli Supabase/Midtrans/Fonnte, aplikasi tetap berjalan penuh dalam **Mode Demo Lokal**.
   ```powershell
   Copy-Item .env.example .env.local
   ```

3. **Jalankan mode pengembangan atau produksi:**
   ```powershell
   # Development
   npm run dev

   # Atau Production Build + Start
   npm run build
   npm run start
   ```
   Buka **`http://localhost:3000`** di browser (halaman login admin: `/login`).

4. **Menjalankan pengecekan tipe & unit test:**
   ```powershell
   npm run typecheck
   npm run test
   ```

## Menghubungkan ke Supabase, Midtrans & Fonnte Asli

1. Buat project di [Supabase](https://supabase.com) dan jalankan seluruh file SQL di folder `supabase/migrations/` secara berurutan (`001` hingga `004`) melalui SQL Editor.
2. Buat akun admin di Supabase Auth, lalu ubah atau tambahkan barisnya pada tabel `public.profiles` dengan `role = 'admin'`.
3. Isi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, kunci **Midtrans**, dan token **Fonnte** pada `.env.local`, lalu ubah `NEXT_PUBLIC_ENABLE_DEMO_MODE=false`.
4. Arahkan *Notification URL* pada dashboard Midtrans ke `https://domain-anda.com/api/webhooks/payment`.
