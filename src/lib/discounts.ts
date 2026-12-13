import type { Addon, Product, Voucher } from "@/types/database.types";

export function getProductDiscountPercent(
  harga: number,
  hargaCoret?: number | null
): number {
  if (!hargaCoret || hargaCoret <= harga || hargaCoret <= 0) return 0;
  return Math.round(((hargaCoret - harga) / hargaCoret) * 100);
}

export function getEffectiveAddonPrice(addon: Pick<Addon, "harga" | "diskon_bundling">): {
  originalPrice: number;
  bundleDiscount: number;
  finalPrice: number;
} {
  const originalPrice = Math.max(0, addon.harga);
  const bundleDiscount = Math.min(originalPrice, Math.max(0, addon.diskon_bundling || 0));
  return {
    originalPrice,
    bundleDiscount,
    finalPrice: Math.max(0, originalPrice - bundleDiscount),
  };
}

export function evaluateVoucherDiscount(params: {
  voucher: Voucher;
  subtotal: number;
  totalQty: number;
  now?: Date;
}): { valid: true; discountAmount: number } | { valid: false; reason: string } {
  const { voucher, subtotal, totalQty, now = new Date() } = params;

  if (!voucher.aktif) {
    return { valid: false, reason: "Kode voucher sedang tidak aktif." };
  }

  if (voucher.berlaku_sampai && new Date(voucher.berlaku_sampai).getTime() < now.getTime()) {
    return { valid: false, reason: `Kode voucher ${voucher.kode} sudah kedaluwarsa.` };
  }

  if (voucher.terpakai >= voucher.kuota) {
    return { valid: false, reason: `Kuota kode voucher ${voucher.kode} sudah habis.` };
  }

  if (subtotal < voucher.min_subtotal) {
    return {
      valid: false,
      reason: `Minimal belanja Rp ${voucher.min_subtotal.toLocaleString("id-ID")} untuk memakai voucher ${voucher.kode}.`,
    };
  }

  if (totalQty < voucher.min_qty) {
    return {
      valid: false,
      reason: `Voucher ${voucher.kode} berlaku untuk pembelian minimal ${voucher.min_qty} unit.`,
    };
  }

  let discount = 0;
  if (voucher.tipe === "nominal") {
    discount = voucher.nilai;
  } else {
    discount = Math.floor((subtotal * voucher.nilai) / 100);
    if (voucher.maks_diskon !== null && voucher.maks_diskon !== undefined) {
      discount = Math.min(discount, voucher.maks_diskon);
    }
  }

  discount = Math.min(Math.max(0, discount), subtotal);
  return { valid: true, discountAmount: discount };
}

export function hasProductPromo(product: Pick<Product, "harga" | "harga_coret">): boolean {
  return getProductDiscountPercent(product.harga, product.harga_coret) > 0;
}
