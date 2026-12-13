"use server";

import { headers } from "next/headers";
import { STORE_CONFIG } from "@/config/store";
import { checkoutSchema, type CheckoutInput } from "@/schemas/checkout.schema";
import { getCustomerSession } from "@/lib/customer-auth";
import {
  attachSnapTokenToOrder,
  createOrderAtomic,
  getDeliveryDateCounts,
  getFullOrderByInvoiceAdmin,
  getServiceAreas,
  processPaymentWebhookEvent,
  validateVoucherPreview,
} from "@/lib/data-repository";
import { createMidtransSnapTransaction, isMidtransConfigured } from "@/lib/payment";
import { dispatchPaidOrderWhatsappNotifications } from "@/lib/notifications";
import { checkRateLimit } from "@/lib/rate-limit";
import { resolveServiceArea, validateDeliveryDate } from "@/lib/shipping";
import { generateInvoiceNumber, normalizeWhatsapp } from "@/lib/utils";

export interface CheckoutActionResult {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  invoice?: string;
  snapToken?: string;
  redirectUrl?: string;
  paymentMode?: "midtrans" | "demo";
}

export async function submitCheckoutAction(
  rawInput: CheckoutInput
): Promise<CheckoutActionResult> {
  try {
    const hdrs = await headers();
    const clientIp =
      hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || "local-client";

    if (!checkRateLimit(`checkout:${clientIp}`, 15, 60_000)) {
      return {
        ok: false,
        error: "Terlalu banyak percobaan checkout. Tunggu satu menit lalu coba lagi.",
      };
    }

    const parsed = checkoutSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        error: "Periksa kembali data formulir Anda.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    const data = parsed.data;

    // 1. Validasi area layanan di server (F-502, F-509)
    const activeAreas = await getServiceAreas(false);
    const area = resolveServiceArea(data.kecamatan, activeAreas);
    if (!area) {
      return {
        ok: false,
        error: `Maaf, kecamatan "${data.kecamatan}" belum termasuk area jangkauan kurir Jazuli Elektronik (Surabaya & Sidoarjo).`,
      };
    }

    // 2. Validasi tanggal kirim & cut-off 15.00 WIB di server (F-504, F-505, F-509)
    const dateCheck = validateDeliveryDate(data.tanggal_kirim, new Date());
    if (!dateCheck.valid) {
      return {
        ok: false,
        error: dateCheck.reason,
      };
    }

    // 2b. Validasi kuota harian kurir/teknisi agar jadwal tidak bentrok
    const dateCounts = await getDeliveryDateCounts();
    if ((dateCounts[data.tanggal_kirim] || 0) >= STORE_CONFIG.maxDailyDeliveries) {
      return {
        ok: false,
        error:
          "Kuota pengiriman & pemasangan pada tanggal tersebut sudah penuh. Silakan pilih tanggal lain.",
      };
    }

    // 3. Jika ada item dengan jasa pasang, pastikan catatan teknisi jelas atau default aman
    const hasInstall = data.items.some((item) => item.addonId !== null);
    if (hasInstall && !data.catatan_teknisi.trim()) {
      return {
        ok: false,
        error:
          "Catatan untuk teknisi wajib diisi karena Anda memilih paket Unit + Pasang (mis. lantai kamar, akses tangga/lift, atau posisi outdoor).",
      };
    }

    const invoice = generateInvoiceNumber(new Date());
    const expiresAt = new Date(
      Date.now() + STORE_CONFIG.paymentExpiryHours * 3600_000
    ).toISOString();
    const normalizedWa = normalizeWhatsapp(data.whatsapp);

    const customerSession = await getCustomerSession();

    // 4. Hitung ulang harga & cadangkan stok secara atomik di server (F-406, Sec 8.1, Sec 8.3)
    const orderResult = await createOrderAtomic({
      invoice,
      userId: customerSession?.userId ?? null,
      nama: data.nama,
      whatsapp: normalizedWa,
      alamat: data.alamat,
      kecamatan: area.kecamatan,
      tanggal_kirim: data.tanggal_kirim,
      catatan_teknisi: data.catatan_teknisi,
      voucherCode: data.voucher_code || null,
      expires_at: expiresAt,
      items: data.items,
    });

    // 5. Buat token Midtrans Snap (atau token Demo jika Midtrans belum dikonfigurasi)
    const snap = await createMidtransSnapTransaction({
      invoice: orderResult.invoice,
      grossAmount: orderResult.total,
      customer: {
        name: data.nama,
        whatsapp: normalizedWa,
        address: data.alamat,
        kecamatan: area.kecamatan,
      },
      items: orderResult.resolvedItems,
      discountAmount: orderResult.discountAmount,
      voucherCode: orderResult.voucherCode,
      ongkir: orderResult.ongkir,
    });

    await attachSnapTokenToOrder({
      orderId: orderResult.orderId,
      token: snap.token,
      redirectUrl: snap.redirectUrl,
    });

    return {
      ok: true,
      invoice: orderResult.invoice,
      snapToken: snap.token,
      redirectUrl: snap.redirectUrl,
      paymentMode: snap.mode,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memproses pesanan.",
    };
  }
}

/**
 * Simulasi pembayaran berhasil HANYA untuk mode demo lokal ketika kunci Midtrans masih dummy.
 */
export async function simulateDemoPaymentAction(
  invoice: string,
  channel: "QRIS" | "VA BCA" | "Kartu Kredit Cicilan" | "PayLater" = "QRIS"
): Promise<{ ok: boolean; error?: string }> {
  if (isMidtransConfigured()) {
    return {
      ok: false,
      error: "Simulasi dinonaktifkan karena Midtrans asli sudah aktif.",
    };
  }

  try {
    const res = await processPaymentWebhookEvent({
      invoice,
      eventId: `demo-${invoice}-settlement`,
      provider: `midtrans-demo (${channel})`,
      transactionStatus: "settlement",
      paymentRef: `DEMO-${channel.replace(/\s+/g, "")}-${Date.now()}`,
      payload: { demo: true, channel },
    });

    if (res.outcome === "paid" && res.order) {
      await dispatchPaidOrderWhatsappNotifications(res.order);
    } else if (!res.order) {
      const order = await getFullOrderByInvoiceAdmin(invoice);
      if (!order) return { ok: false, error: "Pesanan tidak ditemukan." };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memproses simulasi bayar.",
    };
  }
}

export async function applyVoucherPreviewAction(params: {
  kode: string;
  items: Array<{ productId: string; addonId: string | null; qty: number }>;
}) {
  return validateVoucherPreview(params);
}
