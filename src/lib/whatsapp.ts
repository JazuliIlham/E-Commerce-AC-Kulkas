import { STORE_CONFIG } from "@/config/store";
import { formatDateIndo, formatRupiah, normalizeWhatsapp } from "@/lib/utils";
import type { OrderWithDetails } from "@/types/database.types";

export interface WhatsappSendResult {
  ok: boolean;
  mode: "fonnte" | "demo";
  error?: string;
}

export function isFonnteConfigured(): boolean {
  const token = process.env.FONNTE_API_TOKEN || "";
  return Boolean(
    token && !token.includes("placeholder") && !token.includes("dummy")
  );
}

export async function sendFonnteMessage(params: {
  target: string;
  message: string;
}): Promise<WhatsappSendResult> {
  const target = normalizeWhatsapp(params.target);

  if (!isFonnteConfigured()) {
    console.info("[WhatsApp Demo Mode] ->", target, "\n" + params.message);
    return { ok: true, mode: "demo" };
  }

  try {
    const form = new URLSearchParams();
    form.set("target", target);
    form.set("message", params.message);
    form.set("countryCode", "62");

    const response = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: {
        Authorization: process.env.FONNTE_API_TOKEN!,
      },
      body: form,
    });

    const body = (await response.json()) as { status?: boolean; reason?: string };
    if (!response.ok || body.status === false) {
      return {
        ok: false,
        mode: "fonnte",
        error: body.reason || `HTTP ${response.status}`,
      };
    }

    return { ok: true, mode: "fonnte" };
  } catch (err) {
    return {
      ok: false,
      mode: "fonnte",
      error: err instanceof Error ? err.message : "Gagal menghubungi gateway Fonnte",
    };
  }
}

export function buildAdminPaidOrderMessage(order: OrderWithDetails): string {
  const itemLines = order.items
    .map((item, idx) => {
      const addon = item.addon_nama_snapshot
        ? ` + ${item.addon_nama_snapshot}`
        : " (Unit Only)";
      return `${idx + 1}. ${item.nama_snapshot}${addon} x${item.qty} = ${formatRupiah(item.harga_snapshot * item.qty)}`;
    })
    .join("\n");

  return [
    `*PESANAN BARU TERBAYAR — ${STORE_CONFIG.name}*`,
    `Invoice: ${order.invoice}`,
    `Pembeli: ${order.nama} (${order.whatsapp})`,
    `Jadwal Kirim: ${formatDateIndo(order.tanggal_kirim)}`,
    `Kecamatan: ${order.kecamatan}`,
    `Alamat: ${order.alamat}`,
    order.catatan_teknisi
      ? `Catatan Teknisi: ${order.catatan_teknisi}`
      : `Catatan Teknisi: -`,
    ``,
    `*Item Pesanan:*`,
    itemLines,
    ``,
    `Total Dibayar: *${formatRupiah(order.total)}* (termasuk ongkir ${formatRupiah(order.ongkir)})`,
  ].join("\n");
}

export function buildCustomerPaidOrderMessage(
  order: OrderWithDetails,
  siteUrl: string
): string {
  return [
    `Halo ${order.nama}, terima kasih telah berbelanja di *${STORE_CONFIG.name}*!`,
    ``,
    `Pembayaran untuk pesanan *${order.invoice}* sebesar *${formatRupiah(order.total)}* telah kami terima.`,
    `Jadwal pengiriman & pemasangan: *${formatDateIndo(order.tanggal_kirim)}* (Area ${order.kecamatan}).`,
    ``,
    `Pantau status pesanan Anda secara langsung di sini:`,
    `${siteUrl}/order-status/${order.invoice}`,
    ``,
    `Tim admin & teknisi kami akan mengabari saat kurir toko berangkat.`,
  ].join("\n");
}

export function buildCustomerShippedMessage(
  order: OrderWithDetails,
  siteUrl: string
): string {
  return [
    `Halo ${order.nama}, pesanan *${order.invoice}* dari *${STORE_CONFIG.name}* sedang dalam perjalanan!`,
    ``,
    `Kurir toko / teknisi kami sedang menuju lokasi Anda di ${order.kecamatan}.`,
    `Pastikan ada penerima di alamat tujuan.`,
    `Detail status: ${siteUrl}/order-status/${order.invoice}`,
  ].join("\n");
}
