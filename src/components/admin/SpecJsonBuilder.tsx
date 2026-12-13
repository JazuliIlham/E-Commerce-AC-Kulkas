"use client";

import React from "react";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import {
  SPEC_TEMPLATES_BY_CATEGORY,
  type ProductSpecs,
} from "@/types/specs";
import { Button, Input } from "@/components/ui/primitives";

export interface SpecEntry {
  key: string;
  value: string;
}

export function specsObjectToEntries(specs: ProductSpecs): SpecEntry[] {
  return Object.entries(specs || {}).map(([key, val]) => ({
    key,
    value: val === null || val === undefined ? "" : String(val),
  }));
}

export function entriesToSpecsObject(entries: SpecEntry[]): ProductSpecs {
  const result: ProductSpecs = {};
  for (const entry of entries) {
    const k = entry.key.trim();
    if (!k) continue;
    const raw = entry.value.trim();
    if (k === "kapasitas_liter" && /^\d+$/.test(raw)) {
      result[k] = Number(raw);
    } else {
      result[k] = raw;
    }
  }
  return result;
}

export function SpecJsonBuilder({
  entries,
  categorySlug,
  onChange,
}: {
  entries: SpecEntry[];
  categorySlug: string;
  onChange: (next: SpecEntry[]) => void;
}) {
  function applyCategoryTemplate() {
    const template = SPEC_TEMPLATES_BY_CATEGORY[categorySlug];
    if (!template) return;
    const existingMap = new Map(entries.map((e) => [e.key, e.value]));
    const merged: SpecEntry[] = template.map((tpl) => ({
      key: tpl.key,
      value: existingMap.get(tpl.key) ?? "",
    }));
    // Pertahankan kunci tambahan di luar template
    for (const entry of entries) {
      if (entry.key && !template.some((t) => t.key === entry.key)) {
        merged.push(entry);
      }
    }
    onChange(merged);
  }

  function updateRow(idx: number, field: "key" | "value", val: string) {
    const next = entries.map((row, i) =>
      i === idx ? { ...row, [field]: val } : row
    );
    onChange(next);
  }

  function removeRow(idx: number) {
    onChange(entries.filter((_, i) => i !== idx));
  }

  function addRow() {
    onChange([...entries, { key: "", value: "" }]);
  }

  return (
    <div className="space-y-3 rounded-xl border border-[#DBE3EC] bg-[#F6F8FA] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-[#0F1E2E]">
            SpecJsonBuilder (Spesifikasi Dinamis)
          </p>
          <p className="text-[11px] text-slate-500">
            Atribut di bawah otomatis dirender sebagai tabel spesifikasi di halaman detail produk.
          </p>
        </div>
        {SPEC_TEMPLATES_BY_CATEGORY[categorySlug] && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={applyCategoryTemplate}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#0066CC]" />
            Isi Template {categorySlug.toUpperCase()}
          </Button>
        )}
      </div>

      <div className="space-y-2">
        {entries.map((row, idx) => (
          <div key={idx} className="grid grid-cols-12 items-center gap-2">
            <Input
              className="col-span-5 h-9 text-xs font-mono-tech"
              placeholder="kunci (mis. pk)"
              value={row.key}
              onChange={(e) => updateRow(idx, "key", e.target.value)}
            />
            <Input
              className="col-span-6 h-9 text-xs"
              placeholder="nilai (mis. 1 PK)"
              value={row.value}
              onChange={(e) => updateRow(idx, "value", e.target.value)}
            />
            <button
              type="button"
              onClick={() => removeRow(idx)}
              className="col-span-1 flex h-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
              aria-label="Hapus baris spesifikasi"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <Button type="button" variant="outline" size="sm" onClick={addRow}>
        <Plus className="h-3.5 w-3.5" />
        Tambah Atribut
      </Button>
    </div>
  );
}
