-- ============================================================================
-- Jazuli Elektronik - Seed Data Awal (Kategori, Area Surabaya & Sidoarjo,
-- Paket Jasa Pasang, dan Katalog Produk AC & Kulkas)
-- ============================================================================

-- 1. Kategori Utama
INSERT INTO public.categories (nama, slug) VALUES
  ('AC', 'ac'),
  ('Kulkas', 'kulkas')
ON CONFLICT (slug) DO NOTHING;

-- 2. Area Layanan & Ongkir Flat Awal
INSERT INTO public.service_areas (kecamatan, kota, zona, ongkir, aktif) VALUES
  ('Sukodono', 'Sidoarjo', 'SUKODONO', 25000, TRUE),
  ('Waru', 'Sidoarjo', 'SIDOARJO', 50000, TRUE),
  ('Taman', 'Sidoarjo', 'SIDOARJO', 50000, TRUE),
  ('Gedangan', 'Sidoarjo', 'SIDOARJO', 50000, TRUE),
  ('Buduran', 'Sidoarjo', 'SIDOARJO', 50000, TRUE),
  ('Sidoarjo Kota', 'Sidoarjo', 'SIDOARJO', 50000, TRUE),
  ('Surabaya Pusat', 'Surabaya', 'SURABAYA', 75000, TRUE),
  ('Surabaya Timur', 'Surabaya', 'SURABAYA', 75000, TRUE),
  ('Surabaya Barat', 'Surabaya', 'SURABAYA', 75000, TRUE),
  ('Surabaya Utara', 'Surabaya', 'SURABAYA', 75000, TRUE),
  ('Surabaya Selatan', 'Surabaya', 'SURABAYA', 75000, TRUE)
ON CONFLICT (kecamatan) DO UPDATE SET
  kota = EXCLUDED.kota,
  zona = EXCLUDED.zona,
  ongkir = EXCLUDED.ongkir,
  aktif = EXCLUDED.aktif;

-- 3. Paket Jasa Pasang (Terikat Kelas Produk)
INSERT INTO public.addons (nama, harga, kelas_berlaku, deskripsi, garansi_pasang, aktif) VALUES
  (
    'Pasang AC Standar (0,5 – 1 PK)',
    450000,
    ARRAY['ac-05-1pk'],
    'Termasuk jasa teknisi resmi, pipa tembaga 3m, kabel kontrol 3m, selang pembuangan 2m, bracket outdoor, dan vakum unit.',
    'Garansi instalasi & kebocoran freon 30 hari',
    TRUE
  ),
  (
    'Pasang AC Lengkap + Bongkar AC Lama (0,5 – 1 PK)',
    575000,
    ARRAY['ac-05-1pk'],
    'Semua kelengkapan pasang standar 3m plus jasa bongkar unit AC lama di titik yang sama.',
    'Garansi instalasi & kebocoran freon 30 hari',
    TRUE
  ),
  (
    'Pasang AC Standar (1,5 – 2 PK)',
    600000,
    ARRAY['ac-15-2pk'],
    'Termasuk jasa teknisi, pipa tembaga tebal 3m (khusus 1,5–2 PK), kabel kontrol 3m, selang drain 2m, bracket heavy duty, dan vakum.',
    'Garansi instalasi & kebocoran freon 30 hari',
    TRUE
  ),
  (
    'Jasa Pasang & Setting Kulkas (Water Dispenser / Side-by-Side)',
    200000,
    ARRAY['kulkas-besar'],
    'Penempatan posisi, leveling kaki kabinet, pemasangan jalur air dispenser/ice maker (jika ada), dan uji dingin awal.',
    'Garansi kerapian setting 30 hari',
    TRUE
  ),
  (
    'Jasa Penempatan & Unboxing Kulkas Standar',
    100000,
    ARRAY['kulkas-standar'],
    'Bantu angkat hingga titik dapur (lantai 1–2), buka kemasan, leveling kaki kulkas, dan edukasi pemakaian awal.',
    'Garansi penempatan aman 14 hari',
    TRUE
  )
ON CONFLICT DO NOTHING;

-- 4. Produk Awal (AC & Kulkas dengan JSONB specifications)
WITH cat AS (
  SELECT id, slug FROM public.categories
)
INSERT INTO public.products (
  category_id, nama, slug, merek, harga, stok, deskripsi, garansi, foto, kelas_produk, specifications, unggulan, aktif
)
VALUES
  (
    (SELECT id FROM cat WHERE slug = 'ac'),
    'Daikin FTC15NV14 AC Split Standard 0.5 PK R32',
    'daikin-ftc15nv14-05-pk',
    'Daikin',
    3650000,
    8,
    'AC split 0.5 PK paling diminati untuk kamar tidur ukuran 9–12 m2. Dingin cepat, hemat listrik, dan suku cadang mudah.',
    'Garansi resmi Daikin 3 tahun kompresor, 1 tahun sparepart',
    ARRAY['/images/products/daikin-ftc15nv14.jpeg'],
    'ac-05-1pk',
    '{"pk":"0.5 PK","kapasitas_btu":"5.000 BTU/h","daya_watt":"389 Watt","tipe":"Standard","freon":"R32","rekomendasi_ruang":"9 - 12 m2","tingkat_bising":"25 dB"}'::jsonb,
    TRUE,
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'ac'),
    'Gree GWC-09MOO5S AC Split Standard 1 PK',
    'gree-gwc-09moo5s-1-pk',
    'Gree',
    3490000,
    6,
    'AC 1 PK tangguh untuk kamar tidur utama atau ruang kerja 14–18 m2 dengan fitur Frozen Power dan lapisan anti karat.',
    'Garansi resmi Gree 10 tahun kompresor, 5 tahun servis & sparepart',
    ARRAY['/images/products/gree-gwc-09moo5s.jpg'],
    'ac-05-1pk',
    '{"pk":"1 PK","kapasitas_btu":"9.000 BTU/h","daya_watt":"755 Watt","tipe":"Standard","freon":"R32","rekomendasi_ruang":"14 - 18 m2","tingkat_bising":"28 dB"}'::jsonb,
    TRUE,
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'ac'),
    'LG DUALCOOL T10EV4 AC Inverter 1 PK Watt Control-Eco',
    'lg-dualcool-t10ev5-1-pk',
    'LG',
    4550000,
    4,
    'AC Inverter dengan fitur Watt Control 4 level sehingga aman untuk rumah daya listrik 900–1300 VA.',
    'Garansi resmi LG 10 tahun kompresor Dual Inverter, 1 tahun servis',
    ARRAY['/images/products/lg-dualcool-t10ev4.jpg'],
    'ac-05-1pk',
    '{"pk":"1 PK","kapasitas_btu":"9.200 BTU/h","daya_watt":"250 - 920 Watt","tipe":"Inverter","freon":"R32","rekomendasi_ruang":"14 - 18 m2","tingkat_bising":"24 dB"}'::jsonb,
    TRUE,
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'ac'),
    'Sharp AH-A12ZCY AC Split 1.5 PK Turbo Cooling',
    'sharp-ah-a12zcy-15-pk',
    'Sharp',
    4890000,
    2,
    'Kapasitas pendinginan ekstra untuk ruang tamu, ruang keluarga, atau kantor kecil hingga 24 m2.',
    'Garansi resmi Sharp 10 tahun kompresor, 1 tahun sparepart',
    ARRAY['/images/products/sharp-ah-a12zcy.jpg'],
    'ac-15-2pk',
    '{"pk":"1.5 PK","kapasitas_btu":"12.000 BTU/h","daya_watt":"1.050 Watt","tipe":"Standard","freon":"R32","rekomendasi_ruang":"18 - 24 m2","tingkat_bising":"31 dB"}'::jsonb,
    FALSE,
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'ac'),
    'Panasonic CS-PU18XKJ AC Inverter 2 PK Nanoe-G',
    'panasonic-cs-pu18xkj-2-pk',
    'Panasonic',
    8250000,
    0,
    'Pendinginan kuat untuk ruangan luas 25–35 m2 dengan teknologi pembersih udara Nanoe-G.',
    'Garansi resmi Panasonic 3 tahun kompresor, 1 tahun sparepart',
    ARRAY['/images/products/panasonic-cs-pu18xkj.webp'],
    'ac-15-2pk',
    '{"pk":"2 PK","kapasitas_btu":"17.700 BTU/h","daya_watt":"1.440 Watt","tipe":"Inverter","freon":"R32","rekomendasi_ruang":"25 - 35 m2","tingkat_bising":"33 dB"}'::jsonb,
    FALSE,
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'kulkas'),
    'Sharp SJ-246XG-MS Kulkas 2 Pintu 205 Liter Shine',
    'sharp-sj-246xg-ms-205l',
    'Sharp',
    3150000,
    7,
    'Kulkas 2 pintu tanpa bunga es (No Frost) dengan rak tempered glass kuat dan pintu kaca elegan.',
    'Garansi resmi Sharp 5 tahun kompresor, 1 tahun sparepart',
    ARRAY['/images/products/sharp-sj-246xg-ms.jpg'],
    'kulkas-standar',
    '{"kapasitas_liter":205,"jumlah_pintu":"2 Pintu","daya_watt":"100 Watt","inverter":"Tidak","dimensi":"545 x 588 x 1380 mm","fitur":"No Frost, Tempered Glass"}'::jsonb,
    TRUE,
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'kulkas'),
    'LG GN-B215SQMT Kulkas 2 Pintu 225 Liter Smart Inverter',
    'lg-gn-b215sqmt-225l',
    'LG',
    3890000,
    5,
    'Kompresor Smart Inverter senyap dan hemat listrik dengan aliran udara merata Multi Air Flow.',
    'Garansi resmi LG 10 tahun kompresor, 1 tahun sparepart',
    ARRAY['/images/products/lg-gn-b215sqmt.jpg'],
    'kulkas-standar',
    '{"kapasitas_liter":225,"jumlah_pintu":"2 Pintu","daya_watt":"70 Watt","inverter":"Ya (Smart Inverter)","dimensi":"555 x 585 x 1520 mm","fitur":"Moist Balance Crisper, Multi Air Flow"}'::jsonb,
    TRUE,
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'kulkas'),
    'Polytron PRB-189B Kulkas 1 Pintu Belleza 180 Liter',
    'polytron-prb-189b-180l',
    'Polytron',
    1980000,
    9,
    'Kulkas 1 pintu ekonomis cocok untuk kamar kos, kontrakan, atau keluarga kecil dengan freezer jumbo.',
    'Garansi resmi Polytron 5 tahun kompresor, 1 tahun sparepart',
    ARRAY['/images/products/polytron-prb-189b.webp'],
    'kulkas-standar',
    '{"kapasitas_liter":180,"jumlah_pintu":"1 Pintu","daya_watt":"80 Watt","inverter":"Tidak","dimensi":"530 x 513 x 1212 mm","fitur":"Tempered Glass Door, Jumbo Freezer"}'::jsonb,
    FALSE,
    TRUE
  ),
  (
    (SELECT id FROM cat WHERE slug = 'kulkas'),
    'Samsung RS62R5001B4 Kulkas Side-by-Side 647 Liter',
    'samsung-rs62r5001b4-647l',
    'Samsung',
    11450000,
    2,
    'Kapasitas ekstra luas dengan SpaceMax Technology dan kompresor Digital Inverter hemat energi.',
    'Garansi resmi Samsung 20 tahun kompresor Digital Inverter, 1 tahun servis',
    ARRAY['/images/products/samsung-rs62r5001b4.webp'],
    'kulkas-besar',
    '{"kapasitas_liter":647,"jumlah_pintu":"Side by Side (2 Pintu)","daya_watt":"135 Watt","inverter":"Ya (Digital Inverter)","dimensi":"912 x 716 x 1780 mm","fitur":"SpaceMax, All-Around Cooling"}'::jsonb,
    FALSE,
    TRUE
  )
ON CONFLICT (slug) DO NOTHING;
