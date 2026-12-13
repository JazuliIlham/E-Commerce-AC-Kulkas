import type { OrderStatus, PaymentStatus } from "@/types/database.types";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  menunggu_bayar: "Menunggu Bayar",
  dibayar: "Dibayar",
  diproses: "Diproses",
  dikirim: "Dikirim",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "Menunggu Pembayaran",
  paid: "Lunas",
  expired: "Kedaluwarsa",
  failed: "Gagal",
  cancelled: "Dibatalkan",
};

export const ORDER_TIMELINE_STEPS: Array<{
  key: Exclude<OrderStatus, "dibatalkan">;
  label: string;
  description: string;
}> = [
  {
    key: "menunggu_bayar",
    label: "Menunggu Bayar",
    description: "Stok unit dicadangkan, menunggu pembayaran online.",
  },
  {
    key: "dibayar",
    label: "Dibayar",
    description: "Pembayaran terverifikasi, masuk antrean penjadwalan toko.",
  },
  {
    key: "diproses",
    label: "Diproses",
    description: "Unit disiapkan & teknisi/kurir toko dijadwalkan.",
  },
  {
    key: "dikirim",
    label: "Dikirim",
    description: "Kurir toko / teknisi dalam perjalanan ke alamat Anda.",
  },
  {
    key: "selesai",
    label: "Selesai",
    description: "Unit diterima dan/atau selesai dipasang dengan baik.",
  },
];

export const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  menunggu_bayar: ["dibatalkan"],
  dibayar: ["diproses", "dibatalkan"],
  diproses: ["dikirim", "dibatalkan"],
  dikirim: ["selesai"],
  selesai: [],
  dibatalkan: [],
};

export function canTransitionOrderStatus(
  from: OrderStatus,
  to: OrderStatus
): boolean {
  return ALLOWED_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}
