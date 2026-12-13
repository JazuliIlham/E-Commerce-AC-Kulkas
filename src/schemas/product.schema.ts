import { z } from "zod";

export const productSchema = z.object({
  id: z.string().optional(),
  category_id: z.string().min(1, "Kategori wajib dipilih"),
  nama: z.string().trim().min(3, "Nama produk minimal 3 karakter").max(160),
  slug: z
    .string()
    .trim()
    .min(3, "Slug minimal 3 karakter")
    .regex(/^[a-z0-9-]+$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung"),
  merek: z.string().trim().min(2, "Merek wajib diisi").max(60),
  harga: z.coerce.number().int().min(10000, "Harga minimal Rp 10.000"),
  harga_coret: z.coerce.number().int().min(0).nullable().optional(),
  stok: z.coerce.number().int().min(0, "Stok tidak boleh negatif"),
  deskripsi: z.string().trim().min(10, "Deskripsi minimal 10 karakter").max(2000),
  garansi: z.string().trim().min(3, "Informasi garansi wajib diisi").max(250),
  kelas_produk: z.string().trim().min(2, "Kelas produk wajib dipilih"),
  foto: z.array(z.string().min(1)).min(1, "Minimal 1 foto produk"),
  specifications: z.record(
    z.string().min(1),
    z.union([z.string(), z.number(), z.boolean(), z.null()])
  ),
  unggulan: z.boolean().default(false),
  aktif: z.boolean().default(true),
});

export const addonSchema = z.object({
  id: z.string().optional(),
  nama: z.string().trim().min(3, "Nama paket jasa minimal 3 karakter").max(140),
  harga: z.coerce.number().int().min(0, "Harga tidak boleh negatif"),
  diskon_bundling: z.coerce.number().int().min(0, "Diskon bundling tidak boleh negatif").default(0),
  kelas_berlaku: z.array(z.string().min(1)).min(1, "Pilih minimal 1 kelas produk yang berlaku"),
  deskripsi: z.string().trim().min(5, "Deskripsi cakupan wajib diisi").max(500),
  garansi_pasang: z.string().trim().min(3).max(200).default("Garansi jasa pasang 30 hari"),
  aktif: z.boolean().default(true),
});

export type ProductFormInput = z.infer<typeof productSchema>;
export type AddonFormInput = z.infer<typeof addonSchema>;
