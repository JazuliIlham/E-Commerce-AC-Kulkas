import crypto from "crypto";
import fs from "fs";
import path from "path";
import { isSupabaseConfigured, isSupabaseServiceRoleConfigured } from "@/lib/supabase/config";
import { createClient as createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  DEMO_ADDONS,
  DEMO_CATEGORIES,
  DEMO_PRODUCTS,
  DEMO_SERVICE_AREAS,
  DEMO_VOUCHERS,
  DEMO_WHATSAPP_LOGS,
  createInitialDemoOrders,
} from "@/lib/demo-seed";
import {
  evaluateVoucherDiscount,
  getEffectiveAddonPrice,
} from "@/lib/discounts";
import { canTransitionOrderStatus } from "@/lib/order-transitions";
import { resolveServiceArea } from "@/lib/shipping";
import { maskName } from "@/lib/utils";
import type {
  Addon,
  Category,
  OrderStatus,
  OrderWithDetails,
  Product,
  PublicOrderSummary,
  ServiceArea,
  Voucher,
  WhatsappLog,
} from "@/types/database.types";

export interface LocalCustomerRecord {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  passwordHash: string;
  defaultAlamat?: string;
  defaultKecamatan?: string;
  createdAt: string;
}

interface DemoDbShape {
  categories: Category[];
  products: Product[];
  addons: Addon[];
  serviceAreas: ServiceArea[];
  orders: OrderWithDetails[];
  customers?: LocalCustomerRecord[];
  vouchers?: Voucher[];
  paymentEvents: Array<{
    event_id: string;
    order_id: string;
    transaction_status: string;
    waktu: string;
  }>;
  whatsappLogs: WhatsappLog[];
}

const DEMO_FILE_PATH = path.join(process.cwd(), ".demo-data.json");

function loadDemoDb(): DemoDbShape {
  try {
    if (fs.existsSync(DEMO_FILE_PATH)) {
      const raw = fs.readFileSync(DEMO_FILE_PATH, "utf-8");
      const parsed = JSON.parse(raw) as DemoDbShape;
      if (!parsed.vouchers) {
        parsed.vouchers = DEMO_VOUCHERS;
      }
      return parsed;
    }
  } catch {
    // Fallback ke seed awal jika file korup
  }

  const initial: DemoDbShape = {
    categories: DEMO_CATEGORIES,
    products: DEMO_PRODUCTS,
    addons: DEMO_ADDONS,
    serviceAreas: DEMO_SERVICE_AREAS,
    orders: createInitialDemoOrders(),
    vouchers: DEMO_VOUCHERS,
    paymentEvents: [],
    whatsappLogs: DEMO_WHATSAPP_LOGS,
  };
  saveDemoDb(initial);
  return initial;
}

function saveDemoDb(db: DemoDbShape) {
  try {
    fs.writeFileSync(DEMO_FILE_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // Ignore write failures in read-only environments
  }
}

function attachCategories(products: Product[], categories: Category[]): Product[] {
  const map = new Map(categories.map((c) => [c.id, c]));
  return products.map((p) => ({ ...p, category: map.get(p.category_id) }));
}

export async function getCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) {
    return loadDemoDb().categories;
  }
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("categories").select("*").order("nama");
  if (error || !data || data.length === 0) {
    if (error) console.warn("[Supabase getCategories fallback]", error.message);
    return loadDemoDb().categories;
  }
  return data as Category[];
}

export async function getServiceAreas(includeInactive = false): Promise<ServiceArea[]> {
  if (!isSupabaseConfigured()) {
    const areas = loadDemoDb().serviceAreas;
    return includeInactive ? areas : areas.filter((a) => a.aktif);
  }
  const supabase = await createServerSupabase();
  let query = supabase.from("service_areas").select("*").order("kota").order("kecamatan");
  if (!includeInactive) {
    query = query.eq("aktif", true);
  }
  const { data, error } = await query;
  if (error || !data || data.length === 0) {
    if (error) console.warn("[Supabase getServiceAreas fallback]", error.message);
    const areas = loadDemoDb().serviceAreas;
    return includeInactive ? areas : areas.filter((a) => a.aktif);
  }
  return data as ServiceArea[];
}

export async function getProducts(options?: {
  includeInactive?: boolean;
  featuredOnly?: boolean;
}): Promise<Product[]> {
  if (!isSupabaseConfigured()) {
    const db = loadDemoDb();
    let list = attachCategories(db.products, db.categories);
    if (!options?.includeInactive) list = list.filter((p) => p.aktif);
    if (options?.featuredOnly) list = list.filter((p) => p.unggulan);
    return list;
  }

  const supabase = await createServerSupabase();
  let query = supabase
    .from("products")
    .select("*, category:categories(*)")
    .order("created_at", { ascending: false });

  if (!options?.includeInactive) query = query.eq("aktif", true);
  if (options?.featuredOnly) query = query.eq("unggulan", true);

  const { data, error } = await query;
  if (error || !data || data.length === 0) {
    if (error) console.warn("[Supabase getProducts fallback]", error.message);
    const db = loadDemoDb();
    let list = attachCategories(db.products, db.categories);
    if (!options?.includeInactive) list = list.filter((p) => p.aktif);
    if (options?.featuredOnly) list = list.filter((p) => p.unggulan);
    return list;
  }
  return data as Product[];
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!isSupabaseConfigured()) {
    const db = loadDemoDb();
    const list = attachCategories(db.products, db.categories);
    return list.find((p) => p.slug === slug && p.aktif) ?? null;
  }

  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("products")
    .select("*, category:categories(*)")
    .eq("slug", slug)
    .eq("aktif", true)
    .maybeSingle();

  if (error || !data) {
    if (error) console.warn("[Supabase getProductBySlug fallback]", error.message);
    const db = loadDemoDb();
    const list = attachCategories(db.products, db.categories);
    return list.find((p) => p.slug === slug && p.aktif) ?? null;
  }

  return data as Product;
}

export async function getAddons(options?: {
  includeInactive?: boolean;
  kelasProduk?: string;
}): Promise<Addon[]> {
  if (!isSupabaseConfigured()) {
    let list = loadDemoDb().addons;
    if (!options?.includeInactive) list = list.filter((a) => a.aktif);
    if (options?.kelasProduk) {
      list = list.filter(
        (a) =>
          a.kelas_berlaku.length === 0 ||
          a.kelas_berlaku.includes(options.kelasProduk!)
      );
    }
    return list;
  }

  const supabase = await createServerSupabase();
  let query = supabase.from("addons").select("*").order("harga", { ascending: true });
  if (!options?.includeInactive) query = query.eq("aktif", true);
  if (options?.kelasProduk) {
    query = query.contains("kelas_berlaku", [options.kelasProduk]);
  }
  const { data, error } = await query;
  if (error || !data || data.length === 0) {
    if (error) console.warn("[Supabase getAddons fallback]", error.message);
    let list = loadDemoDb().addons;
    if (!options?.includeInactive) list = list.filter((a) => a.aktif);
    if (options?.kelasProduk) {
      list = list.filter(
        (a) =>
          a.kelas_berlaku.length === 0 ||
          a.kelas_berlaku.includes(options.kelasProduk!)
      );
    }
    return list;
  }
  return data as Addon[];
}

export async function createOrderAtomic(params: {
  invoice: string;
  userId?: string | null;
  nama: string;
  whatsapp: string;
  alamat: string;
  kecamatan: string;
  tanggal_kirim: string;
  catatan_teknisi: string;
  voucherCode?: string | null;
  expires_at: string;
  items: Array<{ productId: string; addonId: string | null; qty: number }>;
}): Promise<{
  orderId: string;
  invoice: string;
  subtotal: number;
  discountAmount: number;
  voucherCode: string | null;
  ongkir: number;
  total: number;
  resolvedItems: Array<{ id: string; name: string; price: number; quantity: number }>;
}> {
  if (!isSupabaseServiceRoleConfigured()) {
    const db = loadDemoDb();
    const area = resolveServiceArea(params.kecamatan, db.serviceAreas);
    if (!area) {
      throw new Error(
        `Kecamatan "${params.kecamatan}" berada di luar area jangkauan kurir Jazuli Elektronik (Surabaya & Sidoarjo).`
      );
    }

    let subtotal = 0;
    let totalQty = 0;
    const nowIso = new Date().toISOString();
    const orderId = `ord-${Date.now()}`;
    const orderItems: OrderWithDetails["items"] = [];
    const resolvedItems: Array<{ id: string; name: string; price: number; quantity: number }> = [];

    for (let i = 0; i < params.items.length; i++) {
      const reqItem = params.items[i];
      const prodIdx = db.products.findIndex(
        (p) => p.id === reqItem.productId && p.aktif
      );
      if (prodIdx === -1) {
        throw new Error("Produk tidak ditemukan atau sudah tidak aktif.");
      }
      const product = db.products[prodIdx];
      if (product.stok < reqItem.qty) {
        throw new Error(
          `Stok tidak mencukupi untuk "${product.nama}" (tersedia: ${product.stok}).`
        );
      }

      let addon: Addon | undefined;
      if (reqItem.addonId) {
        addon = db.addons.find((a) => a.id === reqItem.addonId && a.aktif);
        if (!addon) {
          throw new Error("Paket jasa pasang tidak ditemukan atau tidak aktif.");
        }
        if (
          addon.kelas_berlaku.length > 0 &&
          product.kelas_produk &&
          !addon.kelas_berlaku.includes(product.kelas_produk)
        ) {
          throw new Error(
            `Paket "${addon.nama}" tidak kompatibel dengan produk "${product.nama}".`
          );
        }
      }

      const unitPrice = product.harga;
      const addonPrice = addon ? getEffectiveAddonPrice(addon).finalPrice : 0;
      const lineUnitTotal = unitPrice + addonPrice;
      subtotal += lineUnitTotal * reqItem.qty;
      totalQty += reqItem.qty;

      // Cadangkan stok
      db.products[prodIdx] = {
        ...product,
        stok: product.stok - reqItem.qty,
        stok_reserved: (product.stok_reserved ?? 0) + reqItem.qty,
      };

      const itemName = addon ? `${product.nama} + ${addon.nama}` : `${product.nama} (Unit Only)`;
      orderItems.push({
        id: `oi-${Date.now()}-${i}`,
        order_id: orderId,
        product_id: product.id,
        addon_id: addon?.id ?? null,
        nama_snapshot: product.nama,
        addon_nama_snapshot: addon?.nama ?? null,
        harga_unit_snapshot: unitPrice,
        harga_addon_snapshot: addonPrice,
        harga_snapshot: lineUnitTotal,
        qty: reqItem.qty,
      });

      resolvedItems.push({
        id: `${product.id}-${addon?.id ?? "unit"}`,
        name: itemName,
        price: lineUnitTotal,
        quantity: reqItem.qty,
      });
    }

    let discountAmount = 0;
    let appliedVoucherCode: string | null = null;
    const rawCode = (params.voucherCode || "").trim().toUpperCase();
    if (rawCode) {
      const vouchers = db.vouchers ?? [];
      const voucher = vouchers.find((v) => v.kode.toUpperCase() === rawCode);
      if (!voucher) {
        throw new Error(`Kode voucher "${rawCode}" tidak ditemukan.`);
      }
      const check = evaluateVoucherDiscount({
        voucher,
        subtotal,
        totalQty,
      });
      if (!check.valid) {
        throw new Error(check.reason);
      }
      discountAmount = check.discountAmount;
      appliedVoucherCode = voucher.kode;
      voucher.terpakai += 1;
    }

    const total = Math.max(0, subtotal - discountAmount) + area.ongkir;
    const newOrder: OrderWithDetails = {
      id: orderId,
      invoice: params.invoice,
      user_id: params.userId ?? null,
      nama: params.nama,
      whatsapp: params.whatsapp,
      alamat: params.alamat,
      kecamatan: area.kecamatan,
      tanggal_kirim: params.tanggal_kirim,
      catatan_teknisi: params.catatan_teknisi,
      subtotal,
      discount_amount: discountAmount,
      voucher_code: appliedVoucherCode,
      ongkir: area.ongkir,
      total,
      payment_status: "pending",
      order_status: "menunggu_bayar",
      payment_ref: null,
      snap_token: null,
      snap_redirect_url: null,
      expires_at: params.expires_at,
      paid_at: null,
      created_at: nowIso,
      updated_at: nowIso,
      items: orderItems,
      logs: [
        {
          id: `log-${Date.now()}`,
          order_id: orderId,
          status: "menunggu_bayar",
          oleh: "system",
          alasan: "Pesanan dibuat dan stok dicadangkan",
          waktu: nowIso,
        },
      ],
    };

    db.orders.unshift(newOrder);
    if (params.userId) {
      const cust = (db.customers ?? []).find((c) => c.id === params.userId);
      if (cust) {
        cust.defaultAlamat = params.alamat;
        cust.defaultKecamatan = area.kecamatan;
      }
    }
    saveDemoDb(db);

    return {
      orderId,
      invoice: params.invoice,
      subtotal,
      discountAmount,
      voucherCode: appliedVoucherCode,
      ongkir: area.ongkir,
      total,
      resolvedItems,
    };
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("create_order_with_stock_reservation", {
    p_invoice: params.invoice,
    p_nama: params.nama,
    p_whatsapp: params.whatsapp,
    p_alamat: params.alamat,
    p_kecamatan: params.kecamatan,
    p_tanggal_kirim: params.tanggal_kirim,
    p_catatan_teknisi: params.catatan_teknisi,
    p_expires_at: params.expires_at,
    p_items: params.items,
    p_user_id: params.userId ?? null,
    p_voucher_code: params.voucherCode?.trim() || null,
  });

  if (error) {
    throw new Error(error.message);
  }

  const result = data as {
    order_id: string;
    invoice: string;
    subtotal: number;
    discount_amount?: number;
    voucher_code?: string | null;
    ongkir: number;
    total: number;
  };

  const { data: orderItems } = await admin
    .from("order_items")
    .select("*")
    .eq("order_id", result.order_id);

  const resolvedItems = (orderItems ?? []).map((item) => ({
    id: `${item.product_id}-${item.addon_id ?? "unit"}`,
    name: item.addon_nama_snapshot
      ? `${item.nama_snapshot} + ${item.addon_nama_snapshot}`
      : `${item.nama_snapshot} (Unit Only)`,
    price: item.harga_snapshot,
    quantity: item.qty,
  }));

  return {
    orderId: result.order_id,
    invoice: result.invoice,
    subtotal: result.subtotal,
    discountAmount: result.discount_amount ?? 0,
    voucherCode: result.voucher_code ?? null,
    ongkir: result.ongkir,
    total: result.total,
    resolvedItems,
  };
}

export async function attachSnapTokenToOrder(params: {
  orderId: string;
  token: string;
  redirectUrl: string;
}) {
  if (!isSupabaseServiceRoleConfigured()) {
    const db = loadDemoDb();
    const order = db.orders.find((o) => o.id === params.orderId);
    if (order) {
      order.snap_token = params.token;
      order.snap_redirect_url = params.redirectUrl;
      saveDemoDb(db);
    }
    return;
  }

  const admin = createAdminClient();
  await admin
    .from("orders")
    .update({
      snap_token: params.token,
      snap_redirect_url: params.redirectUrl,
    })
    .eq("id", params.orderId);
}

export async function releaseExpiredOrdersIfNeeded() {
  if (!isSupabaseServiceRoleConfigured()) {
    const db = loadDemoDb();
    const now = Date.now();
    let changed = false;

    for (const order of db.orders) {
      if (
        order.payment_status === "pending" &&
        order.order_status === "menunggu_bayar" &&
        new Date(order.expires_at).getTime() < now
      ) {
        for (const item of order.items) {
          const prod = db.products.find((p) => p.id === item.product_id);
          if (prod) {
            prod.stok += item.qty;
            prod.stok_reserved = Math.max(0, (prod.stok_reserved ?? 0) - item.qty);
          }
        }
        order.payment_status = "expired";
        order.order_status = "dibatalkan";
        order.updated_at = new Date().toISOString();
        order.logs.push({
          id: `log-exp-${Date.now()}`,
          order_id: order.id,
          status: "dibatalkan",
          oleh: "system:expiry",
          alasan: "Batas waktu pembayaran berakhir, stok dilepas kembali",
          waktu: new Date().toISOString(),
        });
        changed = true;
      }
    }

    if (changed) saveDemoDb(db);
    return;
  }

  const admin = createAdminClient();
  await admin.rpc("release_expired_orders");
}

export async function getPublicOrderByInvoice(
  invoice: string
): Promise<PublicOrderSummary | null> {
  await releaseExpiredOrdersIfNeeded();

  if (!isSupabaseServiceRoleConfigured()) {
    const db = loadDemoDb();
    const order = db.orders.find((o) => o.invoice === invoice);
    if (!order) return null;

    return {
      invoice: order.invoice,
      nama_tersamarkan: maskName(order.nama),
      kecamatan: order.kecamatan,
      tanggal_kirim: order.tanggal_kirim,
      catatan_teknisi: order.catatan_teknisi,
      subtotal: order.subtotal,
      discount_amount: order.discount_amount ?? 0,
      voucher_code: order.voucher_code ?? null,
      ongkir: order.ongkir,
      total: order.total,
      payment_status: order.payment_status,
      order_status: order.order_status,
      snap_token: order.snap_token,
      snap_redirect_url: order.snap_redirect_url,
      expires_at: order.expires_at,
      paid_at: order.paid_at,
      created_at: order.created_at,
      items: order.items,
      logs: order.logs,
    };
  }

  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("*")
    .eq("invoice", invoice)
    .maybeSingle();

  if (!order) return null;

  const [{ data: items }, { data: logs }] = await Promise.all([
    admin.from("order_items").select("*").eq("order_id", order.id),
    admin
      .from("order_status_logs")
      .select("*")
      .eq("order_id", order.id)
      .order("waktu", { ascending: true }),
  ]);

  return {
    invoice: order.invoice,
    nama_tersamarkan: maskName(order.nama),
    kecamatan: order.kecamatan,
    tanggal_kirim: order.tanggal_kirim,
    catatan_teknisi: order.catatan_teknisi,
    subtotal: order.subtotal,
    discount_amount: order.discount_amount ?? 0,
    voucher_code: order.voucher_code ?? null,
    ongkir: order.ongkir,
    total: order.total,
    payment_status: order.payment_status,
    order_status: order.order_status,
    snap_token: order.snap_token,
    snap_redirect_url: order.snap_redirect_url,
    expires_at: order.expires_at,
    paid_at: order.paid_at,
    created_at: order.created_at,
    items: items ?? [],
    logs: logs ?? [],
  };
}

export async function getFullOrderByInvoiceAdmin(
  invoice: string
): Promise<OrderWithDetails | null> {
  if (!isSupabaseServiceRoleConfigured()) {
    const db = loadDemoDb();
    return db.orders.find((o) => o.invoice === invoice) ?? null;
  }

  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("*")
    .eq("invoice", invoice)
    .maybeSingle();

  if (!order) return null;

  const [{ data: items }, { data: logs }] = await Promise.all([
    admin.from("order_items").select("*").eq("order_id", order.id),
    admin
      .from("order_status_logs")
      .select("*")
      .eq("order_id", order.id)
      .order("waktu", { ascending: true }),
  ]);

  return {
    ...order,
    items: items ?? [],
    logs: logs ?? [],
  };
}

export async function processPaymentWebhookEvent(params: {
  invoice: string;
  eventId: string;
  provider: string;
  transactionStatus: string;
  paymentRef: string | null;
  payload: Record<string, unknown>;
}): Promise<{
  outcome: "paid" | "cancelled" | "duplicate" | "already_paid" | "ignored";
  order: OrderWithDetails | null;
}> {
  if (!isSupabaseServiceRoleConfigured()) {
    const db = loadDemoDb();
    const existing = db.paymentEvents.find((e) => e.event_id === params.eventId);
    if (existing) {
      const order = db.orders.find((o) => o.id === existing.order_id) ?? null;
      return { outcome: "duplicate", order };
    }

    const order = db.orders.find((o) => o.invoice === params.invoice);
    if (!order) {
      throw new Error(`Pesanan ${params.invoice} tidak ditemukan.`);
    }

    const nowIso = new Date().toISOString();
    db.paymentEvents.push({
      event_id: params.eventId,
      order_id: order.id,
      transaction_status: params.transactionStatus,
      waktu: nowIso,
    });

    if (
      params.transactionStatus === "settlement" ||
      params.transactionStatus === "capture"
    ) {
      if (order.payment_status === "paid") {
        saveDemoDb(db);
        return { outcome: "already_paid", order };
      }

      for (const item of order.items) {
        const prod = db.products.find((p) => p.id === item.product_id);
        if (prod) {
          prod.stok_reserved = Math.max(0, (prod.stok_reserved ?? 0) - item.qty);
        }
      }

      order.payment_status = "paid";
      if (order.order_status === "menunggu_bayar") {
        order.order_status = "dibayar";
      }
      order.payment_ref = params.paymentRef ?? order.payment_ref;
      order.paid_at = nowIso;
      order.updated_at = nowIso;
      order.logs.push({
        id: `log-wh-${Date.now()}`,
        order_id: order.id,
        status: "dibayar",
        oleh: `webhook:${params.provider}`,
        alasan: `Pembayaran terkonfirmasi (${params.transactionStatus})`,
        waktu: nowIso,
      });

      saveDemoDb(db);
      return { outcome: "paid", order };
    }

    if (
      params.transactionStatus === "expire" ||
      params.transactionStatus === "cancel" ||
      params.transactionStatus === "deny"
    ) {
      if (order.payment_status === "pending") {
        for (const item of order.items) {
          const prod = db.products.find((p) => p.id === item.product_id);
          if (prod) {
            prod.stok += item.qty;
            prod.stok_reserved = Math.max(0, (prod.stok_reserved ?? 0) - item.qty);
          }
        }
      }

      order.payment_status =
        params.transactionStatus === "expire" ? "expired" : "cancelled";
      order.order_status = "dibatalkan";
      order.payment_ref = params.paymentRef ?? order.payment_ref;
      order.updated_at = nowIso;
      order.logs.push({
        id: `log-wh-${Date.now()}`,
        order_id: order.id,
        status: "dibatalkan",
        oleh: `webhook:${params.provider}`,
        alasan: `Pembayaran ${params.transactionStatus} — stok dilepas kembali`,
        waktu: nowIso,
      });

      saveDemoDb(db);
      return { outcome: "cancelled", order };
    }

    saveDemoDb(db);
    return { outcome: "ignored", order };
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("confirm_order_payment", {
    p_invoice: params.invoice,
    p_event_id: params.eventId,
    p_provider: params.provider,
    p_transaction_status: params.transactionStatus,
    p_payment_ref: params.paymentRef,
    p_payload: params.payload,
  });

  if (error) {
    throw new Error(error.message);
  }

  const res = data as { status: string };
  const order = await getFullOrderByInvoiceAdmin(params.invoice);

  if (res.status === "paid") return { outcome: "paid", order };
  if (res.status === "cancelled") return { outcome: "cancelled", order };
  if (res.status === "duplicate") return { outcome: "duplicate", order };
  if (res.status === "already_paid") return { outcome: "already_paid", order };
  return { outcome: "ignored", order };
}

export async function recordWhatsappLog(log: Omit<WhatsappLog, "id" | "created_at">) {
  if (!isSupabaseServiceRoleConfigured()) {
    const db = loadDemoDb();
    db.whatsappLogs.unshift({
      ...log,
      id: `wa-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      created_at: new Date().toISOString(),
    });
    saveDemoDb(db);
    return;
  }

  const admin = createAdminClient();
  await admin.from("whatsapp_logs").insert(log);
}

// ============================================================================
// Admin Repository Helpers
// ============================================================================
export async function getAllOrdersAdmin(): Promise<OrderWithDetails[]> {
  await releaseExpiredOrdersIfNeeded();

  if (!isSupabaseConfigured()) {
    return loadDemoDb().orders;
  }

  const supabase = await createServerSupabase();
  const { data: orders } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (!orders || orders.length === 0) return [];

  const orderIds = orders.map((o) => o.id);
  const [{ data: items }, { data: logs }] = await Promise.all([
    supabase.from("order_items").select("*").in("order_id", orderIds),
    supabase
      .from("order_status_logs")
      .select("*")
      .in("order_id", orderIds)
      .order("waktu", { ascending: true }),
  ]);

  return orders.map((o) => ({
    ...o,
    items: (items ?? []).filter((i) => i.order_id === o.id),
    logs: (logs ?? []).filter((l) => l.order_id === o.id),
  })) as OrderWithDetails[];
}

export async function getDeliveryDateCounts(): Promise<Record<string, number>> {
  await releaseExpiredOrdersIfNeeded();

  if (!isSupabaseServiceRoleConfigured()) {
    const db = loadDemoDb();
    const counts: Record<string, number> = {};
    for (const o of db.orders) {
      if (o.order_status !== "dibatalkan") {
        counts[o.tanggal_kirim] = (counts[o.tanggal_kirim] || 0) + 1;
      }
    }
    return counts;
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from("orders")
    .select("tanggal_kirim")
    .neq("order_status", "dibatalkan");

  const counts: Record<string, number> = {};
  for (const row of data ?? []) {
    const key = String(row.tanggal_kirim);
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

export async function upsertServiceAreaAdmin(
  input: Omit<ServiceArea, "id"> & { id?: string }
): Promise<ServiceArea> {
  if (!isSupabaseConfigured()) {
    const db = loadDemoDb();
    if (input.id) {
      const idx = db.serviceAreas.findIndex((a) => a.id === input.id);
      if (idx >= 0) {
        db.serviceAreas[idx] = { ...db.serviceAreas[idx], ...input };
        saveDemoDb(db);
        return db.serviceAreas[idx];
      }
    }
    const created: ServiceArea = {
      id: input.id || `area-${Date.now()}`,
      kecamatan: input.kecamatan,
      kota: input.kota,
      zona: input.zona,
      ongkir: input.ongkir,
      aktif: input.aktif,
    };
    db.serviceAreas.push(created);
    saveDemoDb(db);
    return created;
  }

  const supabase = await createServerSupabase();
  if (input.id) {
    const { id, ...rest } = input;
    const { data, error } = await supabase
      .from("service_areas")
      .update(rest)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as ServiceArea;
  }

  const { id: _ignored, ...insertPayload } = input;
  const { data, error } = await supabase
    .from("service_areas")
    .insert(insertPayload)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as ServiceArea;
}

export async function toggleServiceAreaActiveAdmin(
  areaId: string,
  aktif: boolean
) {
  if (!isSupabaseConfigured()) {
    const db = loadDemoDb();
    const area = db.serviceAreas.find((a) => a.id === areaId);
    if (!area) throw new Error("Area layanan tidak ditemukan.");
    area.aktif = aktif;
    saveDemoDb(db);
    return;
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("service_areas")
    .update({ aktif })
    .eq("id", areaId);
  if (error) throw new Error(error.message);
}

export async function updateCustomerProfile(params: {
  userId: string;
  name: string;
  whatsapp: string;
  defaultAlamat: string;
  defaultKecamatan: string;
}) {
  if (!isSupabaseConfigured()) {
    const db = loadDemoDb();
    const cust = (db.customers ?? []).find((c) => c.id === params.userId);
    if (!cust) throw new Error("Akun pembeli tidak ditemukan.");
    cust.name = params.name;
    cust.whatsapp = params.whatsapp;
    cust.defaultAlamat = params.defaultAlamat;
    cust.defaultKecamatan = params.defaultKecamatan;
    saveDemoDb(db);
    return;
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: params.name,
      whatsapp: params.whatsapp,
      default_alamat: params.defaultAlamat,
      default_kecamatan: params.defaultKecamatan,
    })
    .eq("user_id", params.userId);
  if (error) throw new Error(error.message);
}

// ============================================================================
// Voucher & Promo Helpers
// ============================================================================
export async function getVouchersAdmin(): Promise<Voucher[]> {
  if (!isSupabaseConfigured()) {
    return loadDemoDb().vouchers ?? DEMO_VOUCHERS;
  }
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("vouchers")
    .select("*")
    .order("created_at", { ascending: false });
  return (data as Voucher[]) ?? [];
}

export async function upsertVoucherAdmin(
  input: Omit<Voucher, "id" | "terpakai" | "created_at"> & { id?: string }
): Promise<Voucher> {
  const normalizedCode = input.kode.trim().toUpperCase();
  if (!isSupabaseConfigured()) {
    const db = loadDemoDb();
    const list = db.vouchers ?? [...DEMO_VOUCHERS];
    if (input.id) {
      const idx = list.findIndex((v) => v.id === input.id);
      if (idx >= 0) {
        list[idx] = { ...list[idx], ...input, kode: normalizedCode };
        db.vouchers = list;
        saveDemoDb(db);
        return list[idx];
      }
    }
    if (list.some((v) => v.kode.toUpperCase() === normalizedCode)) {
      throw new Error(`Kode voucher "${normalizedCode}" sudah ada.`);
    }
    const created: Voucher = {
      id: `vouch-${Date.now()}`,
      kode: normalizedCode,
      deskripsi: input.deskripsi,
      tipe: input.tipe,
      nilai: input.nilai,
      maks_diskon: input.maks_diskon,
      min_subtotal: input.min_subtotal,
      min_qty: input.min_qty,
      kuota: input.kuota,
      terpakai: 0,
      berlaku_sampai: input.berlaku_sampai,
      aktif: input.aktif,
    };
    db.vouchers = [created, ...list];
    saveDemoDb(db);
    return created;
  }

  const supabase = await createServerSupabase();
  if (input.id) {
    const { id, ...rest } = input;
    const { data, error } = await supabase
      .from("vouchers")
      .update({ ...rest, kode: normalizedCode })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Voucher;
  }

  const { id: _ignored, ...insertPayload } = input;
  const { data, error } = await supabase
    .from("vouchers")
    .insert({ ...insertPayload, kode: normalizedCode })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as Voucher;
}

export async function toggleVoucherActiveAdmin(
  voucherId: string,
  aktif: boolean
) {
  if (!isSupabaseConfigured()) {
    const db = loadDemoDb();
    const v = (db.vouchers ?? []).find((x) => x.id === voucherId);
    if (!v) throw new Error("Voucher tidak ditemukan.");
    v.aktif = aktif;
    saveDemoDb(db);
    return;
  }
  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("vouchers")
    .update({ aktif })
    .eq("id", voucherId);
  if (error) throw new Error(error.message);
}

export async function validateVoucherPreview(params: {
  kode: string;
  items: Array<{ productId: string; addonId: string | null; qty: number }>;
}): Promise<
  | {
      valid: true;
      kode: string;
      deskripsi: string;
      discountAmount: number;
      subtotal: number;
    }
  | { valid: false; reason: string }
> {
  const code = params.kode.trim().toUpperCase();
  if (!code) {
    return { valid: false, reason: "Masukkan kode voucher." };
  }

  const [products, addons] = await Promise.all([
    getProducts({ includeInactive: false }),
    getAddons({ includeInactive: false }),
  ]);

  let subtotal = 0;
  let totalQty = 0;
  for (const reqItem of params.items) {
    const prod = products.find((p) => p.id === reqItem.productId);
    if (!prod) continue;
    const addon = reqItem.addonId
      ? addons.find((a) => a.id === reqItem.addonId)
      : undefined;
    const addonPrice = addon ? getEffectiveAddonPrice(addon).finalPrice : 0;
    subtotal += (prod.harga + addonPrice) * reqItem.qty;
    totalQty += reqItem.qty;
  }

  let voucher: Voucher | undefined;
  if (!isSupabaseServiceRoleConfigured()) {
    const db = loadDemoDb();
    voucher = (db.vouchers ?? []).find((v) => v.kode.toUpperCase() === code);
  } else {
    const admin = createAdminClient();
    const { data } = await admin
      .from("vouchers")
      .select("*")
      .ilike("kode", code)
      .maybeSingle();
    voucher = (data as Voucher) ?? undefined;
  }

  if (!voucher) {
    return { valid: false, reason: `Kode voucher "${code}" tidak ditemukan.` };
  }

  const check = evaluateVoucherDiscount({ voucher, subtotal, totalQty });
  if (!check.valid) {
    return check;
  }

  return {
    valid: true,
    kode: voucher.kode,
    deskripsi: voucher.deskripsi,
    discountAmount: check.discountAmount,
    subtotal,
  };
}

export async function getWhatsappLogsAdmin(): Promise<WhatsappLog[]> {
  if (!isSupabaseConfigured()) {
    return loadDemoDb().whatsappLogs;
  }
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("whatsapp_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  return (data as WhatsappLog[]) ?? [];
}

export async function upsertProductAdmin(
  input: Omit<Product, "category" | "created_at" | "updated_at">
): Promise<Product> {
  if (!isSupabaseConfigured()) {
    const db = loadDemoDb();
    const idx = db.products.findIndex((p) => p.id === input.id);
    if (idx >= 0) {
      db.products[idx] = { ...db.products[idx], ...input };
      saveDemoDb(db);
      return db.products[idx];
    }
    const created: Product = {
      ...input,
      id: input.id || `prod-${Date.now()}`,
      stok_reserved: 0,
    };
    db.products.unshift(created);
    saveDemoDb(db);
    return created;
  }

  const supabase = await createServerSupabase();
  if (input.id) {
    const { id, ...rest } = input;
    const { data, error } = await supabase
      .from("products")
      .update(rest)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Product;
  }

  const { id: _ignored, ...insertPayload } = input;
  const { data, error } = await supabase
    .from("products")
    .insert(insertPayload)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as Product;
}

export async function updateProductStockQuickAdmin(
  productId: string,
  stok: number
) {
  if (stok < 0) throw new Error("Stok tidak boleh negatif.");
  if (!isSupabaseConfigured()) {
    const db = loadDemoDb();
    const prod = db.products.find((p) => p.id === productId);
    if (!prod) throw new Error("Produk tidak ditemukan.");
    prod.stok = stok;
    saveDemoDb(db);
    return;
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("products")
    .update({ stok })
    .eq("id", productId);
  if (error) throw new Error(error.message);
}

export async function toggleProductActiveAdmin(
  productId: string,
  aktif: boolean
) {
  if (!isSupabaseConfigured()) {
    const db = loadDemoDb();
    const prod = db.products.find((p) => p.id === productId);
    if (!prod) throw new Error("Produk tidak ditemukan.");
    prod.aktif = aktif;
    saveDemoDb(db);
    return;
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("products")
    .update({ aktif })
    .eq("id", productId);
  if (error) throw new Error(error.message);
}

export async function upsertAddonAdmin(
  input: Omit<Addon, "created_at" | "updated_at">
): Promise<Addon> {
  if (!isSupabaseConfigured()) {
    const db = loadDemoDb();
    const idx = db.addons.findIndex((a) => a.id === input.id);
    if (idx >= 0) {
      db.addons[idx] = { ...db.addons[idx], ...input };
      saveDemoDb(db);
      return db.addons[idx];
    }
    const created: Addon = {
      ...input,
      id: input.id || `addon-${Date.now()}`,
    };
    db.addons.unshift(created);
    saveDemoDb(db);
    return created;
  }

  const supabase = await createServerSupabase();
  if (input.id) {
    const { id, ...rest } = input;
    const { data, error } = await supabase
      .from("addons")
      .update(rest)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Addon;
  }

  const { id: _ignored, ...insertPayload } = input;
  const { data, error } = await supabase
    .from("addons")
    .insert(insertPayload)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as Addon;
}

export async function toggleAddonActiveAdmin(addonId: string, aktif: boolean) {
  if (!isSupabaseConfigured()) {
    const db = loadDemoDb();
    const addon = db.addons.find((a) => a.id === addonId);
    if (!addon) throw new Error("Paket jasa pasang tidak ditemukan.");
    addon.aktif = aktif;
    saveDemoDb(db);
    return;
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("addons")
    .update({ aktif })
    .eq("id", addonId);
  if (error) throw new Error(error.message);
}

export async function transitionOrderStatusAdmin(params: {
  orderId: string;
  nextStatus: OrderStatus;
  actor: string;
  reason?: string;
}): Promise<OrderWithDetails> {
  if (!isSupabaseConfigured()) {
    const db = loadDemoDb();
    const order = db.orders.find((o) => o.id === params.orderId);
    if (!order) throw new Error("Pesanan tidak ditemukan.");

    if (!canTransitionOrderStatus(order.order_status, params.nextStatus)) {
      throw new Error(
        `Transisi status dari "${order.order_status}" ke "${params.nextStatus}" tidak diizinkan.`
      );
    }

    if (params.nextStatus === "dibatalkan" && !params.reason?.trim()) {
      throw new Error("Alasan pembatalan wajib diisi.");
    }

    if (params.nextStatus === "dibatalkan") {
      for (const item of order.items) {
        const prod = db.products.find((p) => p.id === item.product_id);
        if (prod) {
          prod.stok += item.qty;
          if (order.payment_status === "pending") {
            prod.stok_reserved = Math.max(0, (prod.stok_reserved ?? 0) - item.qty);
          }
        }
      }
      if (order.payment_status === "pending") {
        order.payment_status = "cancelled";
      }
    }

    const nowIso = new Date().toISOString();
    order.order_status = params.nextStatus;
    order.updated_at = nowIso;
    order.logs.push({
      id: `log-adm-${Date.now()}`,
      order_id: order.id,
      status: params.nextStatus,
      oleh: params.actor,
      alasan: params.reason?.trim() || `Status diubah menjadi ${params.nextStatus}`,
      waktu: nowIso,
    });

    saveDemoDb(db);
    return order;
  }

  const supabase = await createServerSupabase();
  const { data: order, error } = await supabase
    .from("orders")
    .select("*")
    .eq("id", params.orderId)
    .single();

  if (error || !order) throw new Error("Pesanan tidak ditemukan.");

  const currentStatus = order.order_status as OrderStatus;
  if (!canTransitionOrderStatus(currentStatus, params.nextStatus)) {
    throw new Error(
      `Transisi status dari "${currentStatus}" ke "${params.nextStatus}" tidak diizinkan.`
    );
  }

  if (params.nextStatus === "dibatalkan" && !params.reason?.trim()) {
    throw new Error("Alasan pembatalan wajib diisi.");
  }

  const admin = createAdminClient();
  if (params.nextStatus === "dibatalkan") {
    const { data: items } = await admin
      .from("order_items")
      .select("*")
      .eq("order_id", order.id);

    for (const item of items ?? []) {
      const { data: prod } = await admin
        .from("products")
        .select("stok, stok_reserved")
        .eq("id", item.product_id)
        .single();
      if (prod) {
        await admin
          .from("products")
          .update({
            stok: prod.stok + item.qty,
            stok_reserved:
              order.payment_status === "pending"
                ? Math.max(0, prod.stok_reserved - item.qty)
                : prod.stok_reserved,
          })
          .eq("id", item.product_id);
      }
    }
  }

  const updatePayload: Record<string, unknown> = {
    order_status: params.nextStatus,
  };
  if (params.nextStatus === "dibatalkan" && order.payment_status === "pending") {
    updatePayload.payment_status = "cancelled";
  }

  await supabase.from("orders").update(updatePayload).eq("id", order.id);
  await supabase.from("order_status_logs").insert({
    order_id: order.id,
    status: params.nextStatus,
    oleh: params.actor,
    alasan: params.reason?.trim() || `Status diubah menjadi ${params.nextStatus}`,
  });

  const updated = await getFullOrderByInvoiceAdmin(order.invoice);
  if (!updated) throw new Error("Gagal memuat ulang pesanan.");
  return updated;
}

// ============================================================================
// Customer Account & Order History Helpers
// ============================================================================
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPasswordHash(password: string, stored: string): boolean {
  const [salt, hashHex] = stored.split(":");
  if (!salt || !hashHex) return false;
  const computed = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hashHex, "hex");
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

export function registerCustomerLocal(params: {
  name: string;
  email: string;
  whatsapp: string;
  password: string;
}): LocalCustomerRecord {
  const db = loadDemoDb();
  const customers = db.customers ?? [];
  const normalizedEmail = params.email.trim().toLowerCase();

  if (customers.some((c) => c.email === normalizedEmail)) {
    throw new Error("Email ini sudah terdaftar. Silakan masuk menggunakan akun Anda.");
  }

  const created: LocalCustomerRecord = {
    id: `cust-${Date.now()}`,
    name: params.name.trim(),
    email: normalizedEmail,
    whatsapp: params.whatsapp,
    passwordHash: hashPassword(params.password),
    createdAt: new Date().toISOString(),
  };

  db.customers = [...customers, created];
  saveDemoDb(db);
  return created;
}

export function authenticateCustomerLocal(params: {
  email: string;
  password: string;
}): LocalCustomerRecord | null {
  const db = loadDemoDb();
  const normalizedEmail = params.email.trim().toLowerCase();
  const customer = (db.customers ?? []).find((c) => c.email === normalizedEmail);
  if (!customer) return null;
  if (!verifyPasswordHash(params.password, customer.passwordHash)) return null;
  return customer;
}

export function findCustomerLocalById(
  userId: string
): LocalCustomerRecord | null {
  const db = loadDemoDb();
  return (db.customers ?? []).find((c) => c.id === userId) ?? null;
}

export async function getOrdersByCustomer(
  userId: string
): Promise<OrderWithDetails[]> {
  await releaseExpiredOrdersIfNeeded();

  if (!isSupabaseConfigured()) {
    const db = loadDemoDb();
    return db.orders.filter((o) => o.user_id === userId);
  }

  const supabase = await createServerSupabase();
  const { data: orders } = await supabase
    .from("orders")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (!orders || orders.length === 0) return [];

  const orderIds = orders.map((o) => o.id);
  const [{ data: items }, { data: logs }] = await Promise.all([
    supabase.from("order_items").select("*").in("order_id", orderIds),
    supabase
      .from("order_status_logs")
      .select("*")
      .in("order_id", orderIds)
      .order("waktu", { ascending: true }),
  ]);

  return orders.map((o) => ({
    ...o,
    items: (items ?? []).filter((i) => i.order_id === o.id),
    logs: (logs ?? []).filter((l) => l.order_id === o.id),
  })) as OrderWithDetails[];
}
