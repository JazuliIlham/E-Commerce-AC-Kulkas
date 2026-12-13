import type { ProductSpecs } from "./specs";

export type PaymentStatus = "pending" | "paid" | "expired" | "failed" | "cancelled";

export type OrderStatus =
  | "menunggu_bayar"
  | "dibayar"
  | "diproses"
  | "dikirim"
  | "selesai"
  | "dibatalkan";

export interface Category {
  id: string;
  nama: string;
  slug: string;
  created_at?: string;
}

export interface Product {
  id: string;
  category_id: string;
  nama: string;
  slug: string;
  merek: string;
  harga: number;
  harga_coret?: number | null;
  stok: number;
  stok_reserved?: number;
  deskripsi: string;
  garansi: string;
  foto: string[];
  kelas_produk: string;
  specifications: ProductSpecs;
  unggulan: boolean;
  aktif: boolean;
  created_at?: string;
  updated_at?: string;
  category?: Category;
}

export interface Addon {
  id: string;
  nama: string;
  harga: number;
  diskon_bundling?: number;
  kelas_berlaku: string[];
  deskripsi: string;
  garansi_pasang: string;
  aktif: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ServiceArea {
  id: string;
  kecamatan: string;
  kota: "Surabaya" | "Sidoarjo" | string;
  zona: string;
  ongkir: number;
  aktif: boolean;
}

export interface Order {
  id: string;
  invoice: string;
  user_id?: string | null;
  nama: string;
  whatsapp: string;
  alamat: string;
  kecamatan: string;
  tanggal_kirim: string;
  catatan_teknisi: string;
  subtotal: number;
  discount_amount?: number;
  voucher_code?: string | null;
  ongkir: number;
  total: number;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  payment_ref: string | null;
  snap_token: string | null;
  snap_redirect_url: string | null;
  expires_at: string;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  addon_id: string | null;
  nama_snapshot: string;
  addon_nama_snapshot: string | null;
  harga_unit_snapshot: number;
  harga_addon_snapshot: number;
  harga_snapshot: number;
  qty: number;
}

export interface OrderStatusLog {
  id: string;
  order_id: string;
  status: string;
  oleh: string;
  alasan: string;
  waktu: string;
}

export interface WhatsappLog {
  id: string;
  order_id: string | null;
  recipient: string;
  target_role: "admin" | "customer";
  message: string;
  status: "pending" | "sent" | "failed";
  error_message: string | null;
  attempts: number;
  created_at: string;
}

export interface OrderWithDetails extends Order {
  items: OrderItem[];
  logs: OrderStatusLog[];
}

export interface PublicOrderSummary {
  invoice: string;
  nama_tersamarkan: string;
  kecamatan: string;
  tanggal_kirim: string;
  catatan_teknisi: string;
  subtotal: number;
  discount_amount?: number;
  voucher_code?: string | null;
  ongkir: number;
  total: number;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  snap_token: string | null;
  snap_redirect_url: string | null;
  expires_at: string;
  paid_at: string | null;
  created_at: string;
  items: OrderItem[];
  logs: OrderStatusLog[];
}

export interface Voucher {
  id: string;
  kode: string;
  deskripsi: string;
  tipe: "nominal" | "persen";
  nilai: number;
  maks_diskon: number | null;
  min_subtotal: number;
  min_qty: number;
  kuota: number;
  terpakai: number;
  berlaku_sampai: string | null;
  aktif: boolean;
  created_at?: string;
}
