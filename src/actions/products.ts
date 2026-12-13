"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  toggleProductActiveAdmin,
  updateProductStockQuickAdmin,
  upsertProductAdmin,
} from "@/lib/data-repository";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient as createServerSupabase } from "@/lib/supabase/server";
import { productSchema, type ProductFormInput } from "@/schemas/product.schema";

export async function saveProductAction(
  rawInput: ProductFormInput
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdmin();
    const parsed = productSchema.safeParse(rawInput);
    if (!parsed.success) {
      const firstErr = Object.values(parsed.error.flatten().fieldErrors)
        .flat()
        .find(Boolean);
      return { ok: false, error: firstErr || "Data produk tidak valid." };
    }

    const d = parsed.data;
    await upsertProductAdmin({
      id: d.id || "",
      category_id: d.category_id,
      nama: d.nama,
      slug: d.slug,
      merek: d.merek,
      harga: d.harga,
      harga_coret: d.harga_coret && d.harga_coret > d.harga ? d.harga_coret : null,
      stok: d.stok,
      deskripsi: d.deskripsi,
      garansi: d.garansi,
      kelas_produk: d.kelas_produk,
      foto: d.foto,
      specifications: d.specifications,
      unggulan: d.unggulan,
      aktif: d.aktif,
    });

    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${d.slug}`);
    revalidatePath("/admin");
    revalidatePath("/admin/products");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan produk.",
    };
  }
}

export async function quickUpdateStockAction(
  productId: string,
  stok: number
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdmin();
    if (!Number.isInteger(stok) || stok < 0) {
      return { ok: false, error: "Stok harus berupa bilangan bulat >= 0." };
    }
    await updateProductStockQuickAdmin(productId, stok);
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/admin");
    revalidatePath("/admin/products");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui stok.",
    };
  }
}

export async function toggleProductActiveAction(
  productId: string,
  aktif: boolean
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdmin();
    await toggleProductActiveAdmin(productId, aktif);
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/admin/products");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengubah status produk.",
    };
  }
}

export async function uploadProductImageAction(
  formData: FormData
): Promise<{ ok: boolean; url?: string; error?: string }> {
  try {
    await requireAdmin();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return { ok: false, error: "File gambar tidak ditemukan." };
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      return {
        ok: false,
        error: "Tipe file harus JPG, PNG, atau WEBP.",
      };
    }

    const maxBytes = 5 * 1024 * 1024; // 5MB sesuai bucket limit
    if (file.size > maxBytes) {
      return { ok: false, error: "Ukuran gambar maksimal 5 MB." };
    }

    if (!isSupabaseConfigured()) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const base64 = buffer.toString("base64");
      return {
        ok: true,
        url: `data:${file.type};base64,${base64}`,
      };
    }

    const supabase = await createServerSupabase();
    const ext = file.name.split(".").pop()?.toLowerCase() || "webp";
    const fileName = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await supabase.storage
      .from("product-images")
      .upload(fileName, file, {
        contentType: file.type,
        upsert: false,
      });

    if (error) {
      return { ok: false, error: error.message };
    }

    const { data } = supabase.storage.from("product-images").getPublicUrl(fileName);
    return { ok: true, url: data.publicUrl };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengunggah foto produk.",
    };
  }
}
