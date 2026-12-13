export interface ServiceAreaConfig {
  id: string;
  kecamatan: string;
  kota: "Surabaya" | "Sidoarjo";
  zona: string;
  ongkir: number;
  aktif: boolean;
}

export const STORE_CONFIG = {
  name: "Jazuli Elektronik",
  shortName: "Jazuli",
  tagline: "Spesialis AC & Kulkas Resmi dengan Teknisi & Kurir Toko Sendiri",
  cityCoverageLabel: "Surabaya & Sidoarjo",
  whatsappNumber:
    process.env.NEXT_PUBLIC_WHATSAPP_STORE_NUMBER || "6281331185474",
  whatsappDisplay: "+62 813-3118-5474",
  adminWhatsappNumber:
    process.env.WHATSAPP_ADMIN_NUMBER || "6281331185474",
  email: "ilhamjazuli56@gmail.com",
  operationalHours: "Senin–Minggu, 08.30–17.00 WIB",
  address: "Jl. Sambungrejo Semambung RT 19 RW 08, Sukodono, Sidoarjo, Jawa Timur",
  currency: "IDR",
  locale: "id-ID",
  timezone: "Asia/Jakarta",
  cutoffHourWib: 15,
  minDeliveryOffsetDays: 1,
  maxDeliveryOffsetDays: 7,
  maxDailyDeliveries: 5,
  paymentExpiryHours: 24,
  lowStockThreshold: 3,
} as const;

/**
 * Konfigurasi terpusat area jangkauan kurir toko & tarif ongkir awal.
 * Ubah tarif ongkir per zona atau daftar kecamatan di sini (sinkron dengan tabel service_areas).
 */
export const SHIPPING_ZONES = {
  SUKODONO: {
    code: "SUKODONO",
    label: "Area Sukodono (Lokasi Toko)",
    flatRate: 25_000,
    estimatedTime: "Kurir toko sendiri (paling dekat dari toko)",
  },
  SIDOARJO: {
    code: "SIDOARJO",
    label: "Area Sidoarjo Lainnya",
    flatRate: 50_000,
    estimatedTime: "Kurir toko sendiri (sesuai tanggal pilih)",
  },
  SURABAYA: {
    code: "SURABAYA",
    label: "Area Surabaya",
    flatRate: 75_000,
    estimatedTime: "Kurir toko sendiri (sesuai tanggal pilih)",
  },
} as const;

export const INITIAL_SERVICE_AREAS: ServiceAreaConfig[] = [
  {
    id: "area-sda-sukodono",
    kecamatan: "Sukodono",
    kota: "Sidoarjo",
    zona: SHIPPING_ZONES.SUKODONO.code,
    ongkir: SHIPPING_ZONES.SUKODONO.flatRate,
    aktif: true,
  },
  {
    id: "area-sda-waru",
    kecamatan: "Waru",
    kota: "Sidoarjo",
    zona: SHIPPING_ZONES.SIDOARJO.code,
    ongkir: SHIPPING_ZONES.SIDOARJO.flatRate,
    aktif: true,
  },
  {
    id: "area-sda-taman",
    kecamatan: "Taman",
    kota: "Sidoarjo",
    zona: SHIPPING_ZONES.SIDOARJO.code,
    ongkir: SHIPPING_ZONES.SIDOARJO.flatRate,
    aktif: true,
  },
  {
    id: "area-sda-gedangan",
    kecamatan: "Gedangan",
    kota: "Sidoarjo",
    zona: SHIPPING_ZONES.SIDOARJO.code,
    ongkir: SHIPPING_ZONES.SIDOARJO.flatRate,
    aktif: true,
  },
  {
    id: "area-sda-buduran",
    kecamatan: "Buduran",
    kota: "Sidoarjo",
    zona: SHIPPING_ZONES.SIDOARJO.code,
    ongkir: SHIPPING_ZONES.SIDOARJO.flatRate,
    aktif: true,
  },
  {
    id: "area-sda-kota",
    kecamatan: "Sidoarjo Kota",
    kota: "Sidoarjo",
    zona: SHIPPING_ZONES.SIDOARJO.code,
    ongkir: SHIPPING_ZONES.SIDOARJO.flatRate,
    aktif: true,
  },
  {
    id: "area-sby-pusat",
    kecamatan: "Surabaya Pusat",
    kota: "Surabaya",
    zona: SHIPPING_ZONES.SURABAYA.code,
    ongkir: SHIPPING_ZONES.SURABAYA.flatRate,
    aktif: true,
  },
  {
    id: "area-sby-timur",
    kecamatan: "Surabaya Timur",
    kota: "Surabaya",
    zona: SHIPPING_ZONES.SURABAYA.code,
    ongkir: SHIPPING_ZONES.SURABAYA.flatRate,
    aktif: true,
  },
  {
    id: "area-sby-barat",
    kecamatan: "Surabaya Barat",
    kota: "Surabaya",
    zona: SHIPPING_ZONES.SURABAYA.code,
    ongkir: SHIPPING_ZONES.SURABAYA.flatRate,
    aktif: true,
  },
  {
    id: "area-sby-utara",
    kecamatan: "Surabaya Utara",
    kota: "Surabaya",
    zona: SHIPPING_ZONES.SURABAYA.code,
    ongkir: SHIPPING_ZONES.SURABAYA.flatRate,
    aktif: true,
  },
  {
    id: "area-sby-selatan",
    kecamatan: "Surabaya Selatan",
    kota: "Surabaya",
    zona: SHIPPING_ZONES.SURABAYA.code,
    ongkir: SHIPPING_ZONES.SURABAYA.flatRate,
    aktif: true,
  },
];

export const RETURN_AND_WARRANTY_POLICY = {
  unitWarranty:
    "Garansi resmi pabrik (kompresor & suku cadang sesuai ketentuan masing-masing merek). Kartu garansi disertakan saat pengiriman.",
  installationWarranty:
    "Garansi jasa pasang toko 30 hari untuk kebocoran freon dan kerapian instalasi pipa yang dikerjakan teknisi internal Jazuli Elektronik.",
  returnPolicy:
    "Penukaran unit cacat pabrik berlaku 1x24 jam setelah serah terima dengan kemasan & kelengkapan utuh. Pengelolaan klaim garansi dan retur ditangani langsung via WhatsApp toko pada versi MVP.",
  extraInstallNotes:
    "Paket pasang standar sudah termasuk pipa tembaga 3m, kabel kontrol 3m, selang pembuangan 2m, dan bracket outdoor. Kebutuhan pipa tambahan atau bongkar AC lama dikonfirmasi di lokasi.",
} as const;
