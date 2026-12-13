import { NextRequest, NextResponse } from "next/server";
import { processPaymentWebhookEvent } from "@/lib/data-repository";
import { dispatchPaidOrderWhatsappNotifications } from "@/lib/notifications";
import { verifyMidtransSignature } from "@/lib/payment";

interface MidtransWebhookPayload {
  order_id?: string;
  status_code?: string;
  gross_amount?: string;
  signature_key?: string;
  transaction_status?: string;
  transaction_id?: string;
  fraud_status?: string;
  payment_type?: string;
}

export async function POST(request: NextRequest) {
  let payload: MidtransWebhookPayload;
  try {
    payload = (await request.json()) as MidtransWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const orderId = payload.order_id;
  const statusCode = payload.status_code;
  const grossAmount = payload.gross_amount;
  const signatureKey = payload.signature_key;
  const txStatus = payload.transaction_status;

  if (!orderId || !statusCode || !grossAmount || !signatureKey || !txStatus) {
    return NextResponse.json(
      { error: "Incomplete Midtrans notification payload" },
      { status: 400 }
    );
  }

  // F-603: Verifikasi signature wajib sebelum memproses mutasi
  const validSignature = verifyMidtransSignature({
    orderId,
    statusCode,
    grossAmount,
    signatureKey,
  });

  if (!validSignature) {
    return NextResponse.json(
      { error: "Invalid Midtrans signature" },
      { status: 401 }
    );
  }

  let normalizedStatus = txStatus;
  if (txStatus === "capture" && payload.fraud_status === "challenge") {
    normalizedStatus = "pending";
  }

  const eventId = `${payload.transaction_id || orderId}:${txStatus}:${statusCode}`;

  try {
    const result = await processPaymentWebhookEvent({
      invoice: orderId,
      eventId,
      provider: "midtrans",
      transactionStatus: normalizedStatus,
      paymentRef: payload.transaction_id || payload.payment_type || null,
      payload: payload as Record<string, unknown>,
    });

    // F-607 & F-1004: Notifikasi WA non-blocking terhadap keberhasilan webhook
    if (result.outcome === "paid" && result.order) {
      try {
        await dispatchPaidOrderWhatsappNotifications(result.order);
      } catch (waErr) {
        console.error("[Webhook WA dispatch error]", waErr);
      }
    }

    return NextResponse.json({
      received: true,
      outcome: result.outcome,
      invoice: orderId,
    });
  } catch (err) {
    console.error("[Webhook processing error]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to process webhook",
      },
      { status: 500 }
    );
  }
}
