-- ============================================================================
-- Jazuli Elektronik - Customer Accounts & Order Ownership (Optional Login)
-- Memisahkan role 'customer' secara ketat dari 'admin'
-- ============================================================================

-- 1. Tambah kolom profil opsional untuk autofill checkout pembeli
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS whatsapp TEXT,
  ADD COLUMN IF NOT EXISTS default_alamat TEXT,
  ADD COLUMN IF NOT EXISTS default_kecamatan TEXT;

-- 2. Tambah user_id opsional pada orders agar pesanan terhubung ke akun pembeli
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);

-- 3. Trigger otomatis membuat profil role='customer' saat pembeli mendaftar
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name, whatsapp, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'whatsapp', ''),
    'customer'
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Kebijakan RLS tambahan: pembeli hanya boleh baca profil & pesanannya sendiri
DROP POLICY IF EXISTS "profiles_update_self_no_role_change" ON public.profiles;
CREATE POLICY "profiles_update_self_no_role_change" ON public.profiles
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND role = (SELECT p.role FROM public.profiles p WHERE p.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "orders_customer_read_own" ON public.orders;
CREATE POLICY "orders_customer_read_own" ON public.orders
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "order_items_customer_read_own" ON public.order_items;
CREATE POLICY "order_items_customer_read_own" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id AND o.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "order_status_logs_customer_read_own" ON public.order_status_logs;
CREATE POLICY "order_status_logs_customer_read_own" ON public.order_status_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_status_logs.order_id AND o.user_id = auth.uid()
    )
  );

-- 5. Perbarui RPC create_order_with_stock_reservation agar menerima p_user_id opsional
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
  p_user_id UUID DEFAULT NULL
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
    catatan_teknisi, subtotal, ongkir, total,
    payment_status, order_status, expires_at
  )
  VALUES (
    p_invoice, p_user_id, p_nama, p_whatsapp, p_alamat, v_area.kecamatan, p_tanggal_kirim,
    COALESCE(p_catatan_teknisi, ''), 0, v_area.ongkir, 0,
    'pending', 'menunggu_bayar', p_expires_at
  )
  RETURNING id INTO v_order_id;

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
