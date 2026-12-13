"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import {
  toggleVoucherActiveAdmin,
  upsertVoucherAdmin,
} from "@/lib/data-repository";

const voucherSchema = z.object({
  id: z.string().optional(),
  kode: z
    .string()
    .trim()
    .min(3, "Kode voucher minimal 3 karakter")
    .max(30)
    .regex(/^[A-Za-z0-9_-]+$/, "Kode hanya boleh huruf, angka, -, atau _"),
  deskripsi: z.string().trim().min(4, "Deskripsi minimal 4 karakter").max(250),
  tipe: z.enum(["nominal", "persen"]),
  nilai: z.coerce.number().int().min(1, "Nilai diskon minimal 1"),
  maks_diskon: z.coerce.number().int().min(0).nullable().optional(),
  min_subtotal: z.coerce.number().int().min(0).default(0),
  min_qty: z.coerce.number().int().min(1).default(1),
  kuota: z.coerce.number().int().min(1).default(50),
  berlaku_sampai: z.string().nullable().optional(),
  aktif: z.boolean().default(true),
});

export async function saveVoucherAction(rawInput: {
  id?: string;
  kode: string;
  deskripsi: string;
  tipe: "nominal" | "persen";
  nilai: number;
  maks_diskon: number | null;
  min_subtotal: number;
  min_qty: number;
  kuota: number;
  berlaku_sampai: string | null;
  aktif: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdmin();
    const parsed = voucherSchema.safeParse(rawInput);
    if (!parsed.success) {
      const firstErr = Object.values(parsed.error.flatten().fieldErrors)
        .flat()
        .find(Boolean);
      return { ok: false, error: firstErr || "Data voucher tidak valid." };
    }

    const d = parsed.data;
    if (d.tipe === "persen" && d.nilai > 90) {
      return { ok: false, error: "Diskon persentase maksimal 90%." };
    }

    await upsertVoucherAdmin({
      id: d.id,
      kode: d.kode.toUpperCase(),
      deskripsi: d.deskripsi,
      tipe: d.tipe,
      nilai: d.nilai,
      maks_diskon: d.tipe === "persen" ? d.maks_diskon || null : null,
      min_subtotal: d.min_subtotal,
      min_qty: d.min_qty,
      kuota: d.kuota,
      berlaku_sampai: d.berlaku_sampai ? new Date(d.berlaku_sampai).toISOString() : null,
      aktif: d.aktif,
    });

    revalidatePath("/checkout");
    revalidatePath("/admin/promos");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan voucher.",
    };
  }
}

export async function toggleVoucherActiveAction(
  voucherId: string,
  aktif: boolean
): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdmin();
    await toggleVoucherActiveAdmin(voucherId, aktif);
    revalidatePath("/checkout");
    revalidatePath("/admin/promos");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengubah status voucher.",
    };
  }
}
