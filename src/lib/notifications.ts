import { STORE_CONFIG } from "@/config/store";
import { recordWhatsappLog } from "@/lib/data-repository";
import {
  buildAdminPaidOrderMessage,
  buildCustomerPaidOrderMessage,
  buildCustomerShippedMessage,
  sendFonnteMessage,
} from "@/lib/whatsapp";
import type { OrderWithDetails } from "@/types/database.types";

/**
 * Mengirim notifikasi WhatsApp ke Admin & Pembeli setelah pembayaran lunas.
 * Kegagalan kirim dicatat ke whatsapp_logs dan TIDAK memblokir webhook (F-1004).
 */
export async function dispatchPaidOrderWhatsappNotifications(
  order: OrderWithDetails
) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const adminMsg = buildAdminPaidOrderMessage(order);
  const adminRes = await sendFonnteMessage({
    target: STORE_CONFIG.adminWhatsappNumber,
    message: adminMsg,
  });
  await recordWhatsappLog({
    order_id: order.id,
    recipient: STORE_CONFIG.adminWhatsappNumber,
    target_role: "admin",
    message: adminMsg,
    status: adminRes.ok ? "sent" : "failed",
    error_message: adminRes.error ?? null,
    attempts: 1,
  });

  const customerMsg = buildCustomerPaidOrderMessage(order, siteUrl);
  const customerRes = await sendFonnteMessage({
    target: order.whatsapp,
    message: customerMsg,
  });
  await recordWhatsappLog({
    order_id: order.id,
    recipient: order.whatsapp,
    target_role: "customer",
    message: customerMsg,
    status: customerRes.ok ? "sent" : "failed",
    error_message: customerRes.error ?? null,
    attempts: 1,
  });
}

export async function dispatchOrderShippedWhatsappNotification(
  order: OrderWithDetails
) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const customerMsg = buildCustomerShippedMessage(order, siteUrl);
  const res = await sendFonnteMessage({
    target: order.whatsapp,
    message: customerMsg,
  });
  await recordWhatsappLog({
    order_id: order.id,
    recipient: order.whatsapp,
    target_role: "customer",
    message: customerMsg,
    status: res.ok ? "sent" : "failed",
    error_message: res.error ?? null,
    attempts: 1,
  });
}
