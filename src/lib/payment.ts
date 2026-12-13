import crypto from "crypto";
import { STORE_CONFIG } from "@/config/store";

export interface MidtransTransactionRequest {
  invoice: string;
  grossAmount: number;
  customer: {
    name: string;
    whatsapp: string;
    address: string;
    kecamatan: string;
  };
  items: Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
  }>;
  discountAmount?: number;
  voucherCode?: string | null;
  ongkir: number;
}

export interface MidtransSnapResult {
  mode: "midtrans" | "demo";
  token: string;
  redirectUrl: string;
}

export function isMidtransConfigured(): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY || "";
  return Boolean(
    serverKey &&
      !serverKey.includes("placeholder") &&
      !serverKey.includes("dummy")
  );
}

export function getMidtransSnapScriptUrl(): string {
  const isProd = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true";
  return isProd
    ? "https://app.midtrans.com/snap/snap.js"
    : "https://app.sandbox.midtrans.com/snap/snap.js";
}

export async function createMidtransSnapTransaction(
  req: MidtransTransactionRequest
): Promise<MidtransSnapResult> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  if (!isMidtransConfigured()) {
    const demoToken = `DEMO-SNAP-${req.invoice}`;
    return {
      mode: "demo",
      token: demoToken,
      redirectUrl: `${siteUrl}/order-status/${req.invoice}?demo_pay=1`,
    };
  }

  const isProd = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true";
  const endpoint = isProd
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";

  const serverKey = process.env.MIDTRANS_SERVER_KEY!;
  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");

  const itemDetails = [
    ...req.items.map((item) => ({
      id: item.id.slice(0, 48),
      price: item.price,
      quantity: item.quantity,
      name: item.name.slice(0, 48),
    })),
    ...(req.discountAmount && req.discountAmount > 0
      ? [
          {
            id: "DISKON-VOUCHER",
            price: -req.discountAmount,
            quantity: 1,
            name: `Voucher ${req.voucherCode || "Promo"}`.slice(0, 48),
          },
        ]
      : []),
    {
      id: "ONGKIR-TOKO",
      price: req.ongkir,
      quantity: 1,
      name: `Ongkir Kurir Toko (${req.customer.kecamatan})`.slice(0, 48),
    },
  ];

  const payload = {
    transaction_details: {
      order_id: req.invoice,
      gross_amount: req.grossAmount,
    },
    item_details: itemDetails,
    customer_details: {
      first_name: req.customer.name,
      phone: req.customer.whatsapp,
      shipping_address: {
        first_name: req.customer.name,
        phone: req.customer.whatsapp,
        address: req.customer.address,
        city: req.customer.kecamatan,
        country_code: "IDN",
      },
    },
    credit_card: {
      secure: true,
      installment: {
        required: false,
      },
    },
    expiry: {
      unit: "hours",
      duration: STORE_CONFIG.paymentExpiryHours,
    },
    callbacks: {
      finish: `${siteUrl}/order-status/${req.invoice}`,
    },
  };

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${authHeader}`,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Midtrans Snap gagal (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { token: string; redirect_url: string };
  return {
    mode: "midtrans",
    token: data.token,
    redirectUrl: data.redirect_url,
  };
}

/**
 * Verifikasi SHA512 signature webhook Midtrans:
 * SHA512(order_id + status_code + gross_amount + ServerKey)
 */
export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
  serverKey?: string;
}): boolean {
  const key = params.serverKey ?? process.env.MIDTRANS_SERVER_KEY ?? "";
  if (!key || !params.signatureKey) return false;

  const raw = `${params.orderId}${params.statusCode}${params.grossAmount}${key}`;
  const expected = crypto.createHash("sha512").update(raw).digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(params.signatureKey.toLowerCase(), "utf8");

  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export async function fetchMidtransTransactionStatus(invoice: string): Promise<{
  transactionStatus: string;
  transactionId?: string;
  paymentType?: string;
  raw: Record<string, unknown>;
}> {
  if (!isMidtransConfigured()) {
    return {
      transactionStatus: "pending",
      raw: { mode: "demo", message: "Midtrans live belum dikonfigurasi" },
    };
  }

  const isProd = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true";
  const endpoint = isProd
    ? `https://api.midtrans.com/v2/${encodeURIComponent(invoice)}/status`
    : `https://api.sandbox.midtrans.com/v2/${encodeURIComponent(invoice)}/status`;

  const serverKey = process.env.MIDTRANS_SERVER_KEY!;
  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");

  const res = await fetch(endpoint, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Basic ${authHeader}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Midtrans status API gagal (${res.status}).`);
  }

  const data = (await res.json()) as {
    transaction_status?: string;
    transaction_id?: string;
    payment_type?: string;
  };

  return {
    transactionStatus: data.transaction_status || "pending",
    transactionId: data.transaction_id,
    paymentType: data.payment_type,
    raw: data as Record<string, unknown>,
  };
}
