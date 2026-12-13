import { z } from "zod";

export const checkoutItemSchema = z.object({
  productId: z.string().min(1, "ID produk tidak valid"),
  addonId: z.string().nullable(),
  qty: z.number().int().min(1, "Jumlah minimal 1").max(20, "Maksimal 20 unit per baris"),
});

export const checkoutSchema = z.object({
  nama: z
    .string()
    .trim()
    .min(3, "Nama lengkap minimal 3 karakter")
    .max(100, "Nama terlalu panjang"),
  whatsapp: z
    .string()
    .trim()
    .transform((val) => val.replace(/[\s-]/g, ""))
    .refine(
      (val) => /^(\+62|62|0)8[1-9][0-9]{7,11}$/.test(val),
      "Nomor WhatsApp tidak valid (gunakan format 08... atau 628...)"
    ),
  alamat: z
    .string()
    .trim()
    .min(12, "Alamat lengkap wajib diisi minimal 12 karakter (sertakan nama jalan, nomor rumah, RT/RW atau patokan)")
    .max(400, "Alamat terlalu panjang"),
  kecamatan: z.string().trim().min(2, "Pilih kecamatan pengiriman"),
  tanggal_kirim: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal kirim tidak valid (YYYY-MM-DD)"),
  catatan_teknisi: z.string().trim().max(400, "Catatan maksimal 400 karakter").optional().default(""),
  voucher_code: z.string().trim().max(40).optional().default(""),
  items: z.array(checkoutItemSchema).min(1, "Keranjang belanja masih kosong"),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type CheckoutItemInput = z.infer<typeof checkoutItemSchema>;
