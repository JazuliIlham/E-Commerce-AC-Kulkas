export type ProductSpecs = Record<string, string | number | boolean | null>;

export const SPEC_LABEL_MAP: Record<string, string> = {
  pk: "Kapasitas PK",
  kapasitas_btu: "Kapasitas Pendinginan",
  kapasitas_liter: "Kapasitas Total",
  jumlah_pintu: "Jumlah Pintu",
  daya_watt: "Konsumsi Daya",
  tipe: "Tipe Kompresor",
  inverter: "Teknologi Inverter",
  freon: "Jenis Refrigeran / Freon",
  rekomendasi_ruang: "Rekomendasi Luas Ruang",
  tingkat_bising: "Tingkat Kebisingan",
  dimensi: "Dimensi (P x L x T)",
  fitur: "Fitur Unggulan",
};

export const SPEC_TEMPLATES_BY_CATEGORY: Record<
  string,
  Array<{ key: string; label: string; placeholder: string }>
> = {
  ac: [
    { key: "pk", label: "Kapasitas PK", placeholder: "mis. 1 PK" },
    { key: "kapasitas_btu", label: "Kapasitas BTU", placeholder: "mis. 9.000 BTU/h" },
    { key: "daya_watt", label: "Daya Listrik", placeholder: "mis. 755 Watt" },
    { key: "tipe", label: "Tipe", placeholder: "Standard / Inverter / Low Watt" },
    { key: "freon", label: "Freon", placeholder: "R32" },
    { key: "rekomendasi_ruang", label: "Luas Ruang", placeholder: "mis. 14 - 18 m2" },
  ],
  kulkas: [
    { key: "kapasitas_liter", label: "Kapasitas (Liter)", placeholder: "mis. 205" },
    { key: "jumlah_pintu", label: "Jumlah Pintu", placeholder: "1 Pintu / 2 Pintu / Side by Side" },
    { key: "daya_watt", label: "Daya Listrik", placeholder: "mis. 100 Watt" },
    { key: "inverter", label: "Inverter", placeholder: "Ya / Tidak" },
    { key: "dimensi", label: "Dimensi", placeholder: "mis. 545 x 588 x 1380 mm" },
    { key: "fitur", label: "Fitur Utama", placeholder: "mis. No Frost, Tempered Glass" },
  ],
};

export function formatSpecLabel(key: string): string {
  if (SPEC_LABEL_MAP[key]) return SPEC_LABEL_MAP[key];
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatSpecValue(key: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "boolean") return value ? "Ya" : "Tidak";
  if (key === "kapasitas_liter" && typeof value === "number") {
    return `${value} Liter`;
  }
  return String(value);
}
