import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  getAvailableDeliveryDates,
  isCutoffPassedWib,
  resolveServiceArea,
  validateDeliveryDate,
} from "./shipping.ts";
import { verifyMidtransSignature } from "./payment.ts";
import { canTransitionOrderStatus } from "./order-transitions.ts";
import { buildCartKey } from "../store/useCartStore.ts";
import {
  createSignedAdminToken,
  createSignedCustomerToken,
  verifySignedAdminToken,
  verifySignedCustomerToken,
} from "./admin-token.ts";
import {
  evaluateVoucherDiscount,
  getEffectiveAddonPrice,
  getProductDiscountPercent,
} from "./discounts.ts";

test("Cut-off 15.00 WIB mengizinkan H+1 sebelum jam 15.00 dan memblokir H+1 setelah jam 15.00 WIB", () => {
  // 2026-12-08 14:59 WIB = 07:59 UTC
  const beforeCutoff = new Date("2026-12-08T07:59:00.000Z");
  assert.equal(isCutoffPassedWib(beforeCutoff), false);
  const datesBefore = getAvailableDeliveryDates(beforeCutoff);
  assert.equal(datesBefore[0].value, "2026-12-09");
  assert.equal(datesBefore[0].dayOffset, 1);
  assert.equal(datesBefore[datesBefore.length - 1].value, "2026-12-15");
  assert.equal(validateDeliveryDate("2026-12-09", beforeCutoff).valid, true);

  // 2026-12-08 15:00 WIB = 08:00 UTC
  const afterCutoff = new Date("2026-12-08T08:00:00.000Z");
  assert.equal(isCutoffPassedWib(afterCutoff), true);
  const datesAfter = getAvailableDeliveryDates(afterCutoff);
  assert.equal(datesAfter[0].value, "2026-12-10");
  assert.equal(datesAfter[0].dayOffset, 2);
  assert.equal(validateDeliveryDate("2026-12-09", afterCutoff).valid, false);
  assert.equal(validateDeliveryDate("2026-12-10", afterCutoff).valid, true);
});

test("Area layanan menerima Sukodono (Rp 25.000), Sidoarjo (Rp 50.000), & Surabaya (Rp 75.000) serta menolak luar jangkauan", () => {
  const sukodono = resolveServiceArea("Sukodono");
  assert.ok(sukodono);
  assert.equal(sukodono.ongkir, 25000);

  const sda = resolveServiceArea("waru");
  assert.ok(sda);
  assert.equal(sda.ongkir, 50000);

  const sby = resolveServiceArea("Surabaya Timur");
  assert.ok(sby);
  assert.equal(sby.ongkir, 75000);

  const outside = resolveServiceArea("Gresik");
  assert.equal(outside, null);
});

test("Kunci keranjang memisahkan Unit Only dan Unit + Pasang untuk produk yang sama", () => {
  const keyUnitOnly = buildCartKey("prod-daikin-05pk", null);
  const keyWithInstall = buildCartKey("prod-daikin-05pk", "addon-ac-05-1pk-std");
  assert.notEqual(keyUnitOnly, keyWithInstall);
});

test("Verifikasi signature webhook Midtrans SHA512 menerima signature valid dan menolak yang salah", () => {
  const serverKey = "SB-Mid-server-test-key";
  const orderId = "JZL-20261208-ABC123";
  const statusCode = "200";
  const grossAmount = "4150000.00";
  const validSig = crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest("hex");

  assert.equal(
    verifyMidtransSignature({
      orderId,
      statusCode,
      grossAmount,
      signatureKey: validSig,
      serverKey,
    }),
    true
  );

  assert.equal(
    verifyMidtransSignature({
      orderId,
      statusCode,
      grossAmount,
      signatureKey: "0".repeat(128),
      serverKey,
    }),
    false
  );
});

test("Transisi status pesanan tidak boleh mundur dan mengikuti aturan MVP", () => {
  assert.equal(canTransitionOrderStatus("dibayar", "diproses"), true);
  assert.equal(canTransitionOrderStatus("diproses", "dikirim"), true);
  assert.equal(canTransitionOrderStatus("dikirim", "selesai"), true);
  assert.equal(canTransitionOrderStatus("dikirim", "diproses"), false);
  assert.equal(canTransitionOrderStatus("dikirim", "dibatalkan"), false);
  assert.equal(canTransitionOrderStatus("dibayar", "dibatalkan"), true);
});

test("Token sesi admin HMAC menerima token sah dan menolak token palsu", async () => {
  const token = await createSignedAdminToken("ilhamjazuli56@gmail.com");
  const verified = await verifySignedAdminToken(token);
  assert.ok(verified);
  assert.equal(verified.email, "ilhamjazuli56@gmail.com");

  assert.equal(await verifySignedAdminToken("demo-admin-authorized"), null);
  assert.equal(await verifySignedAdminToken(`${token}tampered`), null);

  const custToken = await createSignedCustomerToken({
    userId: "cust-1",
    email: "pembeli@gmail.com",
    name: "Rina",
  });
  const custVerified = await verifySignedCustomerToken(custToken);
  assert.ok(custVerified);
  assert.equal(custVerified.userId, "cust-1");
  // Token customer wajib ditolak oleh verifikator admin
  assert.equal(await verifySignedAdminToken(custToken), null);
});

test("Perhitungan diskon harga coret, bundling Unit+Pasang, dan kode voucher berjalan akurat", () => {
  assert.equal(getProductDiscountPercent(3650000, 4150000), 12);
  assert.equal(getProductDiscountPercent(3650000, 3650000), 0);

  const bundling = getEffectiveAddonPrice({ harga: 450000, diskon_bundling: 50000 });
  assert.equal(bundling.finalPrice, 400000);
  assert.equal(bundling.bundleDiscount, 50000);

  const vNominal = {
    id: "v1",
    kode: "JAZULI50",
    deskripsi: "Potongan 50rb",
    tipe: "nominal" as const,
    nilai: 50000,
    maks_diskon: null,
    min_subtotal: 3000000,
    min_qty: 1,
    kuota: 10,
    terpakai: 0,
    berlaku_sampai: null,
    aktif: true,
  };
  const r1 = evaluateVoucherDiscount({ voucher: vNominal, subtotal: 3650000, totalQty: 1 });
  assert.equal(r1.valid, true);
  if (r1.valid) assert.equal(r1.discountAmount, 50000);

  const rFailMin = evaluateVoucherDiscount({ voucher: vNominal, subtotal: 2000000, totalQty: 1 });
  assert.equal(rFailMin.valid, false);

  const vPersen = {
    ...vNominal,
    id: "v2",
    kode: "KOSHEMAT",
    tipe: "persen" as const,
    nilai: 5,
    maks_diskon: 250000,
    min_qty: 2,
  };
  const r2 = evaluateVoucherDiscount({ voucher: vPersen, subtotal: 10000000, totalQty: 2 });
  assert.equal(r2.valid, true);
  if (r2.valid) assert.equal(r2.discountAmount, 250000);
});
