"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import {
  toggleServiceAreaActiveAdmin,
  upsertServiceAreaAdmin,
} from "@/lib/data-repository";

const areaSchema = z.object({
  id: z.string().optional(),
  kecamatan: z.string().trim().min(2, "Nama kecamatan minimal 2 karakter").max(80),
  kota: z.enum(["Surabaya", "Sidoarjo"]),
  ongkir: z.coerce.number().int().min(0, "Ongkir tidak boleh negatif"),
  aktif: z.boolean().default(true),
});

export async function saveServiceAreaAction(rawInput: {
  id?: string;
  kecamatan: string;
  kota: "Surabaya" | "Sidoarjo";
  ongkir: number;
  aktif: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdmin();
    const parsed = areaSchema.safeParse(rawInput);
    if (!parsed.success) {
      const firstErr = Object.values(parsed.error.flatten().fieldErrors)
        .flat()
        .find(Boolean);
      return { ok: false, error: firstErr || "Data area layanan tidak valid." };
    }

    const d = parsed.data;
    await upsertServiceAreaAdmin({
      id: d.id || undefined,
      kecamatan: d.kecamatan,
      kota: d.kota,
      zona: d.kota === "Surabaya" ? "SURABAYA" : "SIDOARJO",
      ongkir: d.ongkir,
      aktif: d.aktif,
    });

    revalidatePath("/");
    revalidatePath("/checkout");
    revalidatePath("/admin/areas");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan area layanan.",
    };
  }
}

export async function toggleServiceAreaActiveAction(
  areaId: string,
  aktif: boolean
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdmin();
    await toggleServiceAreaActiveAdmin(areaId, aktif);
    revalidatePath("/");
    revalidatePath("/checkout");
    revalidatePath("/admin/areas");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengubah status area.",
    };
  }
}
