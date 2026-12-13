"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  getAllOrdersAdmin,
  processPaymentWebhookEvent,
  recordWhatsappLog,
  transitionOrderStatusAdmin,
} from "@/lib/data-repository";
import {
  dispatchOrderShippedWhatsappNotification,
  dispatchPaidOrderWhatsappNotifications,
} from "@/lib/notifications";
import { fetchMidtransTransactionStatus, isMidtransConfigured } from "@/lib/payment";
import { sendFonnteMessage } from "@/lib/whatsapp";
import type { OrderStatus } from "@/types/database.types";

export async function updateOrderStatusAction(params: {
  orderId: string;
  nextStatus: OrderStatus;
  reason?: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const admin = await requireAdmin();
    const updatedOrder = await transitionOrderStatusAdmin({
      orderId: params.orderId,
      nextStatus: params.nextStatus,
      actor: `admin:${admin.name}`,
      reason: params.reason,
    });

    if (params.nextStatus === "dikirim") {
      await dispatchOrderShippedWhatsappNotification(updatedOrder);
    }

    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath(`/order-status/${updatedOrder.invoice}`);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengubah status pesanan.",
    };
  }
}

export async function retryWhatsappNotificationAction(params: {
  orderId: string | null;
  recipient: string;
  targetRole: "admin" | "customer";
  message: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    await requireAdmin();
    const res = await sendFonnteMessage({
      target: params.recipient,
      message: params.message,
    });
    await recordWhatsappLog({
      order_id: params.orderId,
      recipient: params.recipient,
      target_role: params.targetRole,
      message: params.message,
      status: res.ok ? "sent" : "failed",
      error_message: res.error ?? null,
      attempts: 2,
    });
    revalidatePath("/admin/orders");
    return res.ok ? { ok: true } : { ok: false, error: res.error };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengirim ulang WhatsApp.",
    };
  }
}

export async function exportOrdersCsvAction(): Promise<{
  ok: boolean;
  csv?: string;
  error?: string;
}> {
  try {
    await requireAdmin();
    const orders = await getAllOrdersAdmin();
    const header = [
      "Invoice",
      "Tanggal Pesan",
      "Nama Pembeli",
      "WhatsApp",
      "Kecamatan",
      "Tanggal Kirim",
      "Status Bayar",
      "Status Pesanan",
      "Subtotal",
      "Ongkir",
      "Total",
      "Catatan Teknisi",
    ].join(",");

    const escapeCsv = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;

    const rows = orders.map((o) =>
      [
        escapeCsv(o.invoice),
        escapeCsv(o.created_at),
        escapeCsv(o.nama),
        escapeCsv(o.whatsapp),
        escapeCsv(o.kecamatan),
        escapeCsv(o.tanggal_kirim),
        escapeCsv(o.payment_status),
        escapeCsv(o.order_status),
        o.subtotal,
        o.ongkir,
        o.total,
        escapeCsv(o.catatan_teknisi),
      ].join(",")
    );

    return { ok: true, csv: [header, ...rows].join("\n") };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengekspor CSV.",
    };
  }
}

export async function syncMidtransStatusAction(invoice: string): Promise<{
  ok: boolean;
  message?: string;
  error?: string;
}> {
  try {
    await requireAdmin();
    if (!isMidtransConfigured()) {
      return {
        ok: false,
        error:
          "Midtrans live belum dikonfigurasi (masih Mode Demo). Gunakan tombol simulasi bayar di halaman status pesanan.",
      };
    }

    const status = await fetchMidtransTransactionStatus(invoice);
    if (
      status.transactionStatus === "settlement" ||
      status.transactionStatus === "capture" ||
      status.transactionStatus === "expire" ||
      status.transactionStatus === "cancel" ||
      status.transactionStatus === "deny"
    ) {
      const eventId = `manual-sync:${invoice}:${status.transactionStatus}`;
      const res = await processPaymentWebhookEvent({
        invoice,
        eventId,
        provider: "midtrans-manual-sync",
        transactionStatus: status.transactionStatus,
        paymentRef: status.transactionId || status.paymentType || null,
        payload: status.raw,
      });

      if (res.outcome === "paid" && res.order) {
        await dispatchPaidOrderWhatsappNotifications(res.order);
      }

      revalidatePath("/admin");
      revalidatePath("/admin/orders");
      revalidatePath(`/order-status/${invoice}`);
      return {
        ok: true,
        message: `Status Midtrans disinkronkan: ${status.transactionStatus} (${res.outcome}).`,
      };
    }

    return {
      ok: true,
      message: `Status Midtrans saat ini masih: ${status.transactionStatus}.`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal sinkron status Midtrans.",
    };
  }
}
