"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { toggleAddonActiveAdmin, upsertAddonAdmin } from "@/lib/data-repository";
import { addonSchema, type AddonFormInput } from "@/schemas/product.schema";

export async function saveAddonAction(
  rawInput: AddonFormInput
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdmin();
    const parsed = addonSchema.safeParse(rawInput);
    if (!parsed.success) {
      const firstErr = Object.values(parsed.error.flatten().fieldErrors)
        .flat()
        .find(Boolean);
      return { ok: false, error: firstErr || "Data paket jasa pasang tidak valid." };
    }

    const d = parsed.data;
    await upsertAddonAdmin({
      id: d.id || "",
      nama: d.nama,
      harga: d.harga,
      diskon_bundling: d.diskon_bundling,
      kelas_berlaku: d.kelas_berlaku,
      deskripsi: d.deskripsi,
      garansi_pasang: d.garansi_pasang,
      aktif: d.aktif,
    });

    revalidatePath("/products");
    revalidatePath("/admin/addons");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan paket jasa pasang.",
    };
  }
}

export async function toggleAddonActiveAction(
  addonId: string,
  aktif: boolean
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdmin();
    await toggleAddonActiveAdmin(addonId, aktif);
    revalidatePath("/products");
    revalidatePath("/admin/addons");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengubah status paket.",
    };
  }
}
