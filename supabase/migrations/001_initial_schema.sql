-- ============================================================================
-- Jazuli Elektronik - Initial Database Schema, RLS, Functions & Storage
-- Arsitektur: Next.js App Router + Supabase (PostgreSQL, Auth, Storage)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Profiles & Role Helper (Dasar Kebijakan RLS Admin)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('admin', 'customer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE user_id = auth.uid()
      AND role = 'admin'
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. Categories
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. Products (Spesifikasi Dinamis JSONB + Stok Reservasi)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  nama TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  merek TEXT NOT NULL,
  harga INTEGER NOT NULL CHECK (harga >= 0),
  stok INTEGER NOT NULL DEFAULT 0 CHECK (stok >= 0),
  stok_reserved INTEGER NOT NULL DEFAULT 0 CHECK (stok_reserved >= 0),
  deskripsi TEXT NOT NULL DEFAULT '',
  garansi TEXT NOT NULL DEFAULT '',
  foto TEXT[] NOT NULL DEFAULT '{}',
  kelas_produk TEXT NOT NULL DEFAULT '',
  specifications JSONB NOT NULL DEFAULT '{}'::jsonb,
  unggulan BOOLEAN NOT NULL DEFAULT FALSE,
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category_aktif ON public.products(category_id, aktif);
CREATE INDEX IF NOT EXISTS idx_products_merek ON public.products(merek);
CREATE INDEX IF NOT EXISTS idx_products_specs ON public.products USING GIN (specifications);

-- ----------------------------------------------------------------------------
-- 4. Add-ons (Paket Jasa Pasang Terikat Kelas Produk)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.addons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nama TEXT NOT NULL,
  harga INTEGER NOT NULL CHECK (harga >= 0),
  kelas_berlaku TEXT[] NOT NULL DEFAULT '{}',
  deskripsi TEXT NOT NULL DEFAULT '',
  garansi_pasang TEXT NOT NULL DEFAULT 'Garansi jasa pasang 30 hari',
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 5. Service Areas (Jangkauan Kurir Toko & Ongkir per Zona)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.service_areas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kecamatan TEXT NOT NULL UNIQUE,
  kota TEXT NOT NULL,
  zona TEXT NOT NULL,
  ongkir INTEGER NOT NULL CHECK (ongkir >= 0),
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. Orders & Order Items
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  alamat TEXT NOT NULL,
  kecamatan TEXT NOT NULL,
  tanggal_kirim DATE NOT NULL,
  catatan_teknisi TEXT NOT NULL DEFAULT '',
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  ongkir INTEGER NOT NULL CHECK (ongkir >= 0),
  total INTEGER NOT NULL CHECK (total >= 0),
  payment_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'paid', 'expired', 'failed', 'cancelled')),
  order_status TEXT NOT NULL DEFAULT 'menunggu_bayar'
    CHECK (order_status IN ('menunggu_bayar', 'dibayar', 'diproses', 'dikirim', 'selesai', 'dibatalkan')),
  payment_ref TEXT,
  snap_token TEXT,
  snap_redirect_url TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_invoice ON public.orders(invoice);
CREATE INDEX IF NOT EXISTS idx_orders_tanggal_kirim ON public.orders(tanggal_kirim);
CREATE INDEX IF NOT EXISTS idx_orders_statuses ON public.orders(payment_status, order_status);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  addon_id UUID REFERENCES public.addons(id) ON DELETE RESTRICT,
  nama_snapshot TEXT NOT NULL,
  addon_nama_snapshot TEXT,
  harga_unit_snapshot INTEGER NOT NULL CHECK (harga_unit_snapshot >= 0),
  harga_addon_snapshot INTEGER NOT NULL DEFAULT 0 CHECK (harga_addon_snapshot >= 0),
  harga_snapshot INTEGER NOT NULL CHECK (harga_snapshot >= 0),
  qty INTEGER NOT NULL CHECK (qty > 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);

-- ----------------------------------------------------------------------------
-- 7. Order Status Logs (Jejak Audit)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_status_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  oleh TEXT NOT NULL,
  alasan TEXT NOT NULL DEFAULT '',
  waktu TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_status_logs_order_id ON public.order_status_logs(order_id);

-- ----------------------------------------------------------------------------
-- 8. Payment Events (Idempotensi Webhook)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL UNIQUE,
  provider TEXT NOT NULL DEFAULT 'midtrans',
  transaction_status TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  waktu TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 9. WhatsApp Notification Logs (Retryable, Non-blocking)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.whatsapp_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  recipient TEXT NOT NULL,
  target_role TEXT NOT NULL CHECK (target_role IN ('admin', 'customer')),
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  error_message TEXT,
  attempts INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 10. Updated_at Trigger Helper
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_addons_updated_at ON public.addons;
CREATE TRIGGER trg_addons_updated_at BEFORE UPDATE ON public.addons FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_whatsapp_logs_updated_at ON public.whatsapp_logs;
CREATE TRIGGER trg_whatsapp_logs_updated_at BEFORE UPDATE ON public.whatsapp_logs FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 11. Atomic Order Creation + Stock Reservation (Anti-Overselling)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_order_with_stock_reservation(
  p_invoice TEXT,
  p_nama TEXT,
  p_whatsapp TEXT,
  p_alamat TEXT,
  p_kecamatan TEXT,
  p_tanggal_kirim DATE,
  p_catatan_teknisi TEXT,
  p_expires_at TIMESTAMPTZ,
  p_items JSONB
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
  v_qty INTEGER;
  v_unit_price INTEGER;
  v_addon_price INTEGER;
  v_line_subtotal INTEGER;
  v_subtotal INTEGER := 0;
  v_total INTEGER := 0;
  v_order_id UUID;
  v_has_install BOOLEAN := FALSE;
BEGIN
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Keranjang tidak boleh kosong';
  END IF;

  -- Validasi kecamatan jangkauan
  SELECT * INTO v_area
  FROM public.service_areas
  WHERE LOWER(kecamatan) = LOWER(TRIM(p_kecamatan))
    AND aktif = TRUE
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kecamatan % di luar area jangkauan kurir toko', p_kecamatan;
  END IF;

  -- Buat header order sementara (subtotal/total diisi setelah loop)
  INSERT INTO public.orders (
    invoice, nama, whatsapp, alamat, kecamatan, tanggal_kirim,
    catatan_teknisi, subtotal, ongkir, total,
    payment_status, order_status, expires_at
  )
  VALUES (
    p_invoice, p_nama, p_whatsapp, p_alamat, v_area.kecamatan, p_tanggal_kirim,
    COALESCE(p_catatan_teknisi, ''), 0, v_area.ongkir, 0,
    'pending', 'menunggu_bayar', p_expires_at
  )
  RETURNING id INTO v_order_id;

  -- Loop setiap item, kunci baris produk (FOR UPDATE) untuk mencegah race condition
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := COALESCE((v_item->>'qty')::INTEGER, 0);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Jumlah item harus lebih dari 0';
    END IF;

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

      v_addon_price := v_addon.harga;
      v_has_install := TRUE;
    END IF;

    -- Cadangkan stok secara atomik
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

  v_total := v_subtotal + v_area.ongkir;

  UPDATE public.orders
  SET subtotal = v_subtotal,
      ongkir = v_area.ongkir,
      total = v_total
  WHERE id = v_order_id;

  INSERT INTO public.order_status_logs (order_id, status, oleh, alasan)
  VALUES (v_order_id, 'menunggu_bayar', 'system', 'Pesanan dibuat dan stok dicadangkan');

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'invoice', p_invoice,
    'subtotal', v_subtotal,
    'ongkir', v_area.ongkir,
    'total', v_total,
    'has_installation', v_has_install
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 12. Atomic Payment Confirmation (Idempotent via payment_events)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.confirm_order_payment(
  p_invoice TEXT,
  p_event_id TEXT,
  p_provider TEXT,
  p_transaction_status TEXT,
  p_payment_ref TEXT,
  p_payload JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_item RECORD;
  v_existing_event UUID;
BEGIN
  -- Cek idempotensi berdasarkan event_id
  SELECT id INTO v_existing_event
  FROM public.payment_events
  WHERE event_id = p_event_id;

  IF FOUND THEN
    RETURN jsonb_build_object('status', 'duplicate', 'message', 'Event sudah pernah diproses');
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE invoice = p_invoice
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pesanan % tidak ditemukan', p_invoice;
  END IF;

  INSERT INTO public.payment_events (order_id, event_id, provider, transaction_status, payload)
  VALUES (v_order.id, p_event_id, p_provider, p_transaction_status, COALESCE(p_payload, '{}'::jsonb));

  IF p_transaction_status IN ('settlement', 'capture') THEN
    IF v_order.payment_status = 'paid' THEN
      RETURN jsonb_build_object('status', 'already_paid', 'order_id', v_order.id);
    END IF;

    -- Finalisasi pengurangan stok cadangan
    FOR v_item IN SELECT * FROM public.order_items WHERE order_id = v_order.id
    LOOP
      UPDATE public.products
      SET stok_reserved = GREATEST(stok_reserved - v_item.qty, 0)
      WHERE id = v_item.product_id;
    END LOOP;

    UPDATE public.orders
    SET payment_status = 'paid',
        order_status = CASE WHEN order_status = 'menunggu_bayar' THEN 'dibayar' ELSE order_status END,
        payment_ref = COALESCE(p_payment_ref, payment_ref),
        paid_at = NOW()
    WHERE id = v_order.id;

    INSERT INTO public.order_status_logs (order_id, status, oleh, alasan)
    VALUES (v_order.id, 'dibayar', 'webhook:' || p_provider, 'Pembayaran terkonfirmasi (' || p_transaction_status || ')');

    RETURN jsonb_build_object('status', 'paid', 'order_id', v_order.id, 'invoice', v_order.invoice);

  ELSIF p_transaction_status IN ('expire', 'cancel', 'deny') THEN
    IF v_order.payment_status IN ('expired', 'cancelled') OR v_order.order_status = 'dibatalkan' THEN
      RETURN jsonb_build_object('status', 'already_cancelled', 'order_id', v_order.id);
    END IF;

    IF v_order.payment_status = 'pending' THEN
      FOR v_item IN SELECT * FROM public.order_items WHERE order_id = v_order.id
      LOOP
        UPDATE public.products
        SET stok = stok + v_item.qty,
            stok_reserved = GREATEST(stok_reserved - v_item.qty, 0)
        WHERE id = v_item.product_id;
      END LOOP;
    END IF;

    UPDATE public.orders
    SET payment_status = CASE WHEN p_transaction_status = 'expire' THEN 'expired' ELSE 'cancelled' END,
        order_status = 'dibatalkan',
        payment_ref = COALESCE(p_payment_ref, payment_ref)
    WHERE id = v_order.id;

    INSERT INTO public.order_status_logs (order_id, status, oleh, alasan)
    VALUES (v_order.id, 'dibatalkan', 'webhook:' || p_provider, 'Pembayaran ' || p_transaction_status || ' — stok dilepas kembali');

    RETURN jsonb_build_object('status', 'cancelled', 'order_id', v_order.id, 'invoice', v_order.invoice);
  END IF;

  RETURN jsonb_build_object('status', 'ignored', 'order_id', v_order.id);
END;
$$;

-- ----------------------------------------------------------------------------
-- 13. Release Expired Orders (Dapat dipanggil cron atau saat cek status)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.release_expired_orders()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
  v_item RECORD;
  v_count INTEGER := 0;
BEGIN
  FOR v_order IN
    SELECT * FROM public.orders
    WHERE payment_status = 'pending'
      AND order_status = 'menunggu_bayar'
      AND expires_at < NOW()
    FOR UPDATE SKIP LOCKED
  LOOP
    FOR v_item IN SELECT * FROM public.order_items WHERE order_id = v_order.id
    LOOP
      UPDATE public.products
      SET stok = stok + v_item.qty,
          stok_reserved = GREATEST(stok_reserved - v_item.qty, 0)
      WHERE id = v_item.product_id;
    END LOOP;

    UPDATE public.orders
    SET payment_status = 'expired',
        order_status = 'dibatalkan'
    WHERE id = v_order.id;

    INSERT INTO public.order_status_logs (order_id, status, oleh, alasan)
    VALUES (v_order.id, 'dibatalkan', 'system:expiry', 'Batas waktu pembayaran berakhir, stok dilepas kembali');

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;

-- ----------------------------------------------------------------------------
-- 14. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_logs ENABLE ROW LEVEL SECURITY;

-- Profiles: user membaca miliknya, admin membaca semua
CREATE POLICY "profiles_select_self_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- Categories: publik dapat membaca, hanya admin menulis
CREATE POLICY "categories_public_read" ON public.categories
  FOR SELECT USING (TRUE);
CREATE POLICY "categories_admin_write" ON public.categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Products: publik membaca produk aktif, admin penuh
CREATE POLICY "products_public_read_active" ON public.products
  FOR SELECT USING (aktif = TRUE OR public.is_admin());
CREATE POLICY "products_admin_write" ON public.products
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Addons: publik membaca addon aktif, admin penuh
CREATE POLICY "addons_public_read_active" ON public.addons
  FOR SELECT USING (aktif = TRUE OR public.is_admin());
CREATE POLICY "addons_admin_write" ON public.addons
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Service Areas: publik membaca area aktif, admin penuh
CREATE POLICY "service_areas_public_read_active" ON public.service_areas
  FOR SELECT USING (aktif = TRUE OR public.is_admin());
CREATE POLICY "service_areas_admin_write" ON public.service_areas
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Orders, Items, Status Logs: HANYA admin (pembeli akses via Server Action / status sanitized)
CREATE POLICY "orders_admin_all" ON public.orders
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "order_items_admin_all" ON public.order_items
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "order_status_logs_admin_all" ON public.order_status_logs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Payment events & WA logs: hanya admin (webhook memakai Service Role key)
CREATE POLICY "payment_events_admin_read" ON public.payment_events
  FOR SELECT USING (public.is_admin());

CREATE POLICY "whatsapp_logs_admin_all" ON public.whatsapp_logs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 15. Supabase Storage Bucket (Foto Produk)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "product_images_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

CREATE POLICY "product_images_admin_upload" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

CREATE POLICY "product_images_admin_update" ON storage.objects
  FOR UPDATE USING (bucket_id = 'product-images' AND public.is_admin());

CREATE POLICY "product_images_admin_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'product-images' AND public.is_admin());
