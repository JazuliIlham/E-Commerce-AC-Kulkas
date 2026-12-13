"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Edit3, Plus, Search, Upload, X } from "lucide-react";
import {
  quickUpdateStockAction,
  saveProductAction,
  toggleProductActiveAction,
  uploadProductImageAction,
} from "@/actions/products";
import { getProductDiscountPercent } from "@/lib/discounts";
import { formatRupiah } from "@/lib/utils";
import type { Category, Product } from "@/types/database.types";
import {
  SpecJsonBuilder,
  entriesToSpecsObject,
  specsObjectToEntries,
  type SpecEntry,
} from "@/components/admin/SpecJsonBuilder";
import { Badge, Button, Input, Select, Textarea } from "@/components/ui/primitives";

const PRODUCT_CLASSES = [
  { value: "ac-05-1pk", label: "AC 0,5 – 1 PK" },
  { value: "ac-15-2pk", label: "AC 1,5 – 2 PK" },
  { value: "kulkas-standar", label: "Kulkas Standar (1–2 Pintu)" },
  { value: "kulkas-besar", label: "Kulkas Besar (Side-by-Side)" },
];

export function AdminProductsClient({
  products,
  categories,
}: {
  products: Product[];
  categories: Category[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [stockDrafts, setStockDrafts] = useState<Record<string, number>>({});
  const [savingStockId, setSavingStockId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Modal Form State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [nama, setNama] = useState("");
  const [slug, setSlug] = useState("");
  const [merek, setMerek] = useState("");
  const [harga, setHarga] = useState("3500000");
  const [hargaCoret, setHargaCoret] = useState("");
  const [stok, setStok] = useState("5");
  const [deskripsi, setDeskripsi] = useState("");
  const [garansi, setGaransi] = useState("Garansi resmi kompresor 5 tahun, sparepart 1 tahun");
  const [kelasProduk, setKelasProduk] = useState("ac-05-1pk");
  const [fotoList, setFotoList] = useState<string[]>(["/images/products/ac-daikin.svg"]);
  const [specEntries, setSpecEntries] = useState<SpecEntry[]>([]);
  const [unggulan, setUnggulan] = useState(false);
  const [aktif, setAktif] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.nama.toLowerCase().includes(q) ||
        p.merek.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
    );
  }, [products, search]);

  function openNewModal() {
    const defaultCat = categories[0];
    setEditingProduct(null);
    setCategoryId(defaultCat?.id || "");
    setNama("");
    setSlug("");
    setMerek("");
    setHarga("3500000");
    setHargaCoret("");
    setStok("5");
    setDeskripsi("");
    setGaransi("Garansi resmi kompresor 5 tahun, sparepart 1 tahun");
    setKelasProduk(defaultCat?.slug === "kulkas" ? "kulkas-standar" : "ac-05-1pk");
    setFotoList([
      defaultCat?.slug === "kulkas"
        ? "/images/products/kulkas-sharp.svg"
        : "/images/products/ac-daikin.svg",
    ]);
    setSpecEntries(
      defaultCat?.slug === "kulkas"
        ? [
            { key: "kapasitas_liter", value: "205" },
            { key: "jumlah_pintu", value: "2 Pintu" },
            { key: "daya_watt", value: "100 Watt" },
          ]
        : [
            { key: "pk", value: "1 PK" },
            { key: "kapasitas_btu", value: "9.000 BTU/h" },
            { key: "daya_watt", value: "755 Watt" },
            { key: "freon", value: "R32" },
          ]
    );
    setUnggulan(false);
    setAktif(true);
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(prod: Product) {
    setEditingProduct(prod);
    setCategoryId(prod.category_id);
    setNama(prod.nama);
    setSlug(prod.slug);
    setMerek(prod.merek);
    setHarga(String(prod.harga));
    setHargaCoret(prod.harga_coret ? String(prod.harga_coret) : "");
    setStok(String(prod.stok));
    setDeskripsi(prod.deskripsi);
    setGaransi(prod.garansi);
    setKelasProduk(prod.kelas_produk || "ac-05-1pk");
    setFotoList(prod.foto?.length ? prod.foto : ["/images/products/ac-daikin.svg"]);
    setSpecEntries(specsObjectToEntries(prod.specifications));
    setUnggulan(prod.unggulan);
    setAktif(prod.aktif);
    setFormError(null);
    setModalOpen(true);
  }

  async function handleQuickStockSave(productId: string, fallbackStock: number) {
    const nextStock = stockDrafts[productId] ?? fallbackStock;
    setSavingStockId(productId);
    const res = await quickUpdateStockAction(productId, Number(nextStock));
    setSavingStockId(null);
    if (!res.ok) {
      setFeedback(res.error || "Gagal memperbarui stok.");
      return;
    }
    setFeedback("Stok berhasil diperbarui.");
    router.refresh();
  }

  async function handleToggleActive(prod: Product) {
    const res = await toggleProductActiveAction(prod.id, !prod.aktif);
    if (!res.ok) {
      setFeedback(res.error || "Gagal mengubah status produk.");
      return;
    }
    setFeedback(
      `Produk "${prod.nama}" ${!prod.aktif ? "diaktifkan" : "diarsipkan"}.`
    );
    router.refresh();
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFormError(null);
    const fd = new FormData();
    fd.append("file", file);
    const res = await uploadProductImageAction(fd);
    setUploading(false);
    if (!res.ok || !res.url) {
      setFormError(res.error || "Gagal unggah foto.");
      return;
    }
    setFotoList((prev) => [res.url!, ...prev.filter((u) => !u.startsWith("/images/"))]);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    const res = await saveProductAction({
      id: editingProduct?.id,
      category_id: categoryId,
      nama,
      slug,
      merek,
      harga: Number(harga),
      harga_coret: hargaCoret.trim() ? Number(hargaCoret) : null,
      stok: Number(stok),
      deskripsi,
      garansi,
      kelas_produk: kelasProduk,
      foto: fotoList,
      specifications: entriesToSpecsObject(specEntries),
      unggulan,
      aktif,
    });

    setSubmitting(false);
    if (!res.ok) {
      setFormError(res.error || "Gagal menyimpan produk.");
      return;
    }

    setModalOpen(false);
    setFeedback(editingProduct ? "Produk diperbarui." : "Produk baru ditambahkan.");
    router.refresh();
  }

  const activeCategorySlug =
    categories.find((c) => c.id === categoryId)?.slug || "ac";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F1E2E]">
            Manajemen Produk
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Edit stok langsung dari daftar, atur spesifikasi dinamis JSONB, atau arsipkan unit.
          </p>
        </div>

        <Button onClick={openNewModal}>
          <Plus className="h-4 w-4" />
          Tambah Produk
        </Button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-[#0066CC]">
          {feedback}
        </div>
      )}

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama, merek, atau slug..."
          className="pl-9"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#DBE3EC] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-[#F6F8FA] text-xs font-bold text-slate-600">
            <tr>
              <th className="px-4 py-3">Produk</th>
              <th className="px-4 py-3">Kategori &amp; Kelas</th>
              <th className="px-4 py-3">Harga</th>
              <th className="px-4 py-3">Edit Stok Cepat</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((prod) => {
              const draftVal = stockDrafts[prod.id] ?? prod.stok;
              const stockChanged = draftVal !== prod.stok;
              return (
                <tr key={prod.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={prod.foto?.[0] || "/images/products/ac-daikin.svg"}
                        alt={prod.nama}
                        className="h-11 w-14 shrink-0 rounded-lg border border-slate-200 bg-[#EFF4F9] object-contain p-1"
                      />
                      <div>
                        <p className="font-bold text-[#0F1E2E]">{prod.nama}</p>
                        <p className="text-xs text-slate-500">
                          {prod.merek} · <span className="font-mono-tech">{prod.slug}</span>
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-semibold text-[#0F1E2E]">
                      {prod.category?.nama || "-"}
                    </span>
                    <p className="text-slate-500">{prod.kelas_produk}</p>
                  </td>
                  <td className="px-4 py-3 font-bold text-[#0F1E2E] tabular-nums">
                    {formatRupiah(prod.harga)}
                    {getProductDiscountPercent(prod.harga, prod.harga_coret) > 0 && (
                      <span className="block text-[11px] font-medium text-slate-400 line-through">
                        {formatRupiah(prod.harga_coret!)}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        value={draftVal}
                        onChange={(e) =>
                          setStockDrafts((prev) => ({
                            ...prev,
                            [prod.id]: Math.max(0, Number(e.target.value)),
                          }))
                        }
                        className="h-9 w-20 rounded-lg border border-slate-300 px-2.5 text-xs font-bold tabular-nums"
                        aria-label={`Stok ${prod.nama}`}
                      />
                      {stockChanged && (
                        <Button
                          size="sm"
                          disabled={savingStockId === prod.id}
                          onClick={() => handleQuickStockSave(prod.id, prod.stok)}
                        >
                          Simpan
                        </Button>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={prod.aktif ? "green" : "neutral"}>
                      {prod.aktif ? "Aktif" : "Diarsipkan"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditModal(prod)}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleToggleActive(prod)}
                      >
                        {prod.aktif ? "Arsipkan" : "Aktifkan"}
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1E2E]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h2 className="text-lg font-extrabold text-[#0F1E2E]">
                {editingProduct ? "Edit Produk" : "Tambah Produk Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Kategori *
                  </label>
                  <Select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nama}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Kelas Kompatibilitas Jasa Pasang *
                  </label>
                  <Select
                    value={kelasProduk}
                    onChange={(e) => setKelasProduk(e.target.value)}
                  >
                    {PRODUCT_CLASSES.map((cls) => (
                      <option key={cls.value} value={cls.value}>
                        {cls.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Produk *
                </label>
                <Input
                  value={nama}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNama(val);
                    if (!editingProduct) {
                      setSlug(
                        val
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/^-|-$/g, "")
                      );
                    }
                  }}
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Slug URL *
                  </label>
                  <Input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    className="font-mono-tech"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Merek *
                  </label>
                  <Input
                    value={merek}
                    onChange={(e) => setMerek(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Harga Jual (Rp) *
                  </label>
                  <Input
                    type="number"
                    min={10000}
                    value={harga}
                    onChange={(e) => setHarga(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Harga Coret (Opsional)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="Kosongkan jika non-promo"
                    value={hargaCoret}
                    onChange={(e) => setHargaCoret(e.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Stok Awal *
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={stok}
                    onChange={(e) => setStok(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Garansi Resmi Unit *
                </label>
                <Input
                  value={garansi}
                  onChange={(e) => setGaransi(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Deskripsi Produk *
                </label>
                <Textarea
                  rows={3}
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  required
                />
              </div>

              {/* Photo Upload (F-914) */}
              <div className="rounded-xl border border-slate-200 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F1E2E]">
                    Foto Produk (Maks 5MB · JPG/PNG/WEBP)
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F1E2E] hover:bg-slate-50">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? "Mengunggah..." : "Unggah Foto"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                  </label>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {fotoList.map((url, idx) => (
                    <img
                      key={idx}
                      src={url}
                      alt={`Preview ${idx + 1}`}
                      className="h-14 w-16 rounded-lg border border-slate-200 object-contain p-1"
                    />
                  ))}
                </div>
              </div>

              {/* Dynamic Spec Builder (F-913) */}
              <SpecJsonBuilder
                entries={specEntries}
                categorySlug={activeCategorySlug}
                onChange={setSpecEntries}
              />

              <div className="flex flex-wrap gap-5 text-xs font-semibold text-slate-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={unggulan}
                    onChange={(e) => setUnggulan(e.target.checked)}
                    className="h-4 w-4 accent-[#0066CC]"
                  />
                  Tampilkan sebagai Produk Unggulan di Beranda
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aktif}
                    onChange={(e) => setAktif(e.target.checked)}
                    className="h-4 w-4 accent-[#0066CC]"
                  />
                  Aktif (Tampil di Katalog)
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalOpen(false)}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Menyimpan..." : "Simpan Produk"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
