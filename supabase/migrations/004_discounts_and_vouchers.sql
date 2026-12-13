-- ============================================================================
-- Jazuli Elektronik - Diskon Produk (Harga Coret), Diskon Bundling Jasa Pasang,
-- dan Sistem Kode Voucher Checkout
-- ============================================================================

-- 1. Harga Coret pada Products
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS harga_coret INTEGER CHECK (harga_coret IS NULL OR harga_coret >= 0);

-- 2. Diskon Bundling pada Addons (potongan saat dipasang bersama unit)
ALTER TABLE public.addons
  ADD COLUMN IF NOT EXISTS diskon_bundling INTEGER NOT NULL DEFAULT 0 CHECK (diskon_bundling >= 0);

-- 3. Tabel Vouchers
CREATE TABLE IF NOT EXISTS public.vouchers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kode TEXT NOT NULL UNIQUE,
  deskripsi TEXT NOT NULL DEFAULT '',
  tipe TEXT NOT NULL CHECK (tipe IN ('nominal', 'persen')),
  nilai INTEGER NOT NULL CHECK (nilai > 0),
  maks_diskon INTEGER CHECK (maks_diskon IS NULL OR maks_diskon >= 0),
  min_subtotal INTEGER NOT NULL DEFAULT 0 CHECK (min_subtotal >= 0),
  min_qty INTEGER NOT NULL DEFAULT 1 CHECK (min_qty >= 1),
  kuota INTEGER NOT NULL DEFAULT 100 CHECK (kuota >= 1),
  terpakai INTEGER NOT NULL DEFAULT 0 CHECK (terpakai >= 0),
  berlaku_sampai TIMESTAMPTZ,
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.vouchers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "vouchers_admin_all" ON public.vouchers;
CREATE POLICY "vouchers_admin_all" ON public.vouchers
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP TRIGGER IF EXISTS trg_vouchers_updated_at ON public.vouchers;
CREATE TRIGGER trg_vouchers_updated_at
  BEFORE UPDATE ON public.vouchers
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 4. Kolom Diskon & Voucher pada Orders
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS discount_amount INTEGER NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  ADD COLUMN IF NOT EXISTS voucher_code TEXT;

-- 5. Update Seed Awal: beberapa produk promo harga coret, bundling pasang, & 2 voucher awal
UPDATE public.products
SET harga_coret = 4150000
WHERE slug = 'daikin-ftc15nv14-05-pk' AND harga_coret IS NULL;

UPDATE public.products
SET harga_coret = 3890000
WHERE slug = 'gree-gwc-09moo5s-1-pk' AND harga_coret IS NULL;

UPDATE public.products
SET harga_coret = 3550000
WHERE slug = 'sharp-sj-246xg-ms-205l' AND harga_coret IS NULL;

UPDATE public.addons
SET diskon_bundling = 50000
WHERE nama ILIKE '%Pasang AC%' AND diskon_bundling = 0;

INSERT INTO public.vouchers (kode, deskripsi, tipe, nilai, maks_diskon, min_subtotal, min_qty, kuota, terpakai, aktif)
VALUES
  ('JAZULI50', 'Potongan Rp 50.000 untuk pembelian minimal Rp 3.000.000', 'nominal', 50000, NULL, 3000000, 1, 100, 0, TRUE),
  ('KOSHEMAT', 'Diskon 5% (maks. Rp 250.000) untuk pembelian minimal 2 unit', 'persen', 5, 250000, 2000000, 2, 50, 0, TRUE)
ON CONFLICT (kode) DO NOTHING;

-- 6. Perbarui RPC create_order_with_stock_reservation dengan bundling & voucher atomik
CREATE OR REPLACE FUNCTION public.create_order_with_stock_reservation(
  p_invoice TEXT,
  p_nama TEXT,
  p_whatsapp TEXT,
  p_alamat TEXT,
  p_kecamatan TEXT,
  p_tanggal_kirim DATE,
  p_catatan_teknisi TEXT,
  p_expires_at TIMESTAMPTZ,
  p_items JSONB,
  p_user_id UUID DEFAULT NULL,
  p_voucher_code TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_area RECORD;
  v_item JSONB;
  v_product RECORD;
  v_addon RECORD;
  v_voucher RECORD;
  v_qty INTEGER;
  v_total_qty INTEGER := 0;
  v_unit_price INTEGER;
  v_addon_price INTEGER;
  v_line_subtotal INTEGER;
  v_subtotal INTEGER := 0;
  v_discount INTEGER := 0;
  v_voucher_code TEXT := NULL;
  v_total INTEGER := 0;
  v_order_id UUID;
  v_has_install BOOLEAN := FALSE;
BEGIN
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Keranjang tidak boleh kosong';
  END IF;

  SELECT * INTO v_area
  FROM public.service_areas
  WHERE LOWER(kecamatan) = LOWER(TRIM(p_kecamatan))
    AND aktif = TRUE
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kecamatan % di luar area jangkauan kurir toko', p_kecamatan;
  END IF;

  INSERT INTO public.orders (
    invoice, user_id, nama, whatsapp, alamat, kecamatan, tanggal_kirim,
    catatan_teknisi, subtotal, discount_amount, voucher_code, ongkir, total,
    payment_status, order_status, expires_at
  )
  VALUES (
    p_invoice, p_user_id, p_nama, p_whatsapp, p_alamat, v_area.kecamatan, p_tanggal_kirim,
    COALESCE(p_catatan_teknisi, ''), 0, 0, NULL, v_area.ongkir, 0,
    'pending', 'menunggu_bayar', p_expires_at
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := COALESCE((v_item->>'qty')::INTEGER, 0);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Jumlah item harus lebih dari 0';
    END IF;
    v_total_qty := v_total_qty + v_qty;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = (v_item->>'productId')::UUID
      AND aktif = TRUE
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Produk tidak ditemukan atau sudah tidak aktif';
    END IF;

    IF v_product.stok < v_qty THEN
      RAISE EXCEPTION 'Stok tidak mencukupi untuk produk % (tersedia: %)', v_product.nama, v_product.stok;
    END IF;

    v_unit_price := v_product.harga;
    v_addon_price := 0;
    v_addon := NULL;

    IF (v_item->>'addonId') IS NOT NULL AND (v_item->>'addonId') <> '' THEN
      SELECT * INTO v_addon
      FROM public.addons
      WHERE id = (v_item->>'addonId')::UUID
        AND aktif = TRUE;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Paket jasa pasang tidak ditemukan atau tidak aktif';
      END IF;

      IF array_length(v_addon.kelas_berlaku, 1) IS NOT NULL
         AND v_product.kelas_produk <> ''
         AND NOT (v_product.kelas_produk = ANY(v_addon.kelas_berlaku)) THEN
        RAISE EXCEPTION 'Paket jasa pasang % tidak kompatibel dengan kelas produk %', v_addon.nama, v_product.nama;
      END IF;

      v_addon_price := GREATEST(0, v_addon.harga - COALESCE(v_addon.diskon_bundling, 0));
      v_has_install := TRUE;
    END IF;

    UPDATE public.products
    SET stok = stok - v_qty,
        stok_reserved = stok_reserved + v_qty
    WHERE id = v_product.id;

    v_line_subtotal := (v_unit_price + v_addon_price) * v_qty;
    v_subtotal := v_subtotal + v_line_subtotal;

    INSERT INTO public.order_items (
      order_id, product_id, addon_id,
      nama_snapshot, addon_nama_snapshot,
      harga_unit_snapshot, harga_addon_snapshot, harga_snapshot, qty
    )
    VALUES (
      v_order_id,
      v_product.id,
      CASE WHEN v_addon.id IS NOT NULL THEN v_addon.id ELSE NULL END,
      v_product.nama,
      CASE WHEN v_addon.id IS NOT NULL THEN v_addon.nama ELSE NULL END,
      v_unit_price,
      v_addon_price,
      v_unit_price + v_addon_price,
      v_qty
    );
  END LOOP;

  -- Validasi & klaim voucher secara atomik jika diberikan
  IF p_voucher_code IS NOT NULL AND TRIM(p_voucher_code) <> '' THEN
    SELECT * INTO v_voucher
    FROM public.vouchers
    WHERE UPPER(kode) = UPPER(TRIM(p_voucher_code))
      AND aktif = TRUE
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Kode voucher % tidak ditemukan atau tidak aktif', p_voucher_code;
    END IF;

    IF v_voucher.berlaku_sampai IS NOT NULL AND v_voucher.berlaku_sampai < NOW() THEN
      RAISE EXCEPTION 'Kode voucher % sudah kedaluwarsa', v_voucher.kode;
    END IF;

    IF v_voucher.terpakai >= v_voucher.kuota THEN
      RAISE EXCEPTION 'Kuota kode voucher % sudah habis', v_voucher.kode;
    END IF;

    IF v_subtotal < v_voucher.min_subtotal THEN
      RAISE EXCEPTION 'Minimal belanja untuk voucher % belum terpenuhi', v_voucher.kode;
    END IF;

    IF v_total_qty < v_voucher.min_qty THEN
      RAISE EXCEPTION 'Minimal jumlah unit untuk voucher % adalah % unit', v_voucher.kode, v_voucher.min_qty;
    END IF;

    IF v_voucher.tipe = 'nominal' THEN
      v_discount := v_voucher.nilai;
    ELSE
      v_discount := FLOOR(v_subtotal * v_voucher.nilai / 100.0);
      IF v_voucher.maks_diskon IS NOT NULL THEN
        v_discount := LEAST(v_discount, v_voucher.maks_diskon);
      END IF;
    END IF;

    v_discount := LEAST(v_discount, v_subtotal);
    v_voucher_code := v_voucher.kode;

    UPDATE public.vouchers
    SET terpakai = terpakai + 1
    WHERE id = v_voucher.id;
  END IF;

  v_total := GREATEST(0, v_subtotal - v_discount) + v_area.ongkir;

  UPDATE public.orders
  SET subtotal = v_subtotal,
      discount_amount = v_discount,
      voucher_code = v_voucher_code,
      ongkir = v_area.ongkir,
      total = v_total
  WHERE id = v_order_id;

  INSERT INTO public.order_status_logs (order_id, status, oleh, alasan)
  VALUES (v_order_id, 'menunggu_bayar', 'system', 'Pesanan dibuat dan stok dicadangkan');

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'invoice', p_invoice,
    'subtotal', v_subtotal,
    'discount_amount', v_discount,
    'voucher_code', v_voucher_code,
    'ongkir', v_area.ongkir,
    'total', v_total,
    'has_installation', v_has_install
  );
END;
$$;
