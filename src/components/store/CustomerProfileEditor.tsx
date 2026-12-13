"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Edit3, Save } from "lucide-react";
import { updateCustomerProfileAction } from "@/actions/customer-auth";
import type { CustomerSession } from "@/lib/customer-auth";
import type { ServiceArea } from "@/types/database.types";
import { Button, Input, Select, Textarea } from "@/components/ui/primitives";

export function CustomerProfileEditor({
  session,
  serviceAreas,
}: {
  session: CustomerSession;
  serviceAreas: ServiceArea[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(session.name);
  const [whatsapp, setWhatsapp] = useState(session.whatsapp);
  const [defaultKecamatan, setDefaultKecamatan] = useState(
    session.defaultKecamatan || serviceAreas[0]?.kecamatan || ""
  );
  const [defaultAlamat, setDefaultAlamat] = useState(session.defaultAlamat || "");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    setSaving(true);
    const res = await updateCustomerProfileAction({
      name,
      whatsapp,
      defaultAlamat,
      defaultKecamatan,
    });
    setSaving(false);
    if (!res.ok) {
      setErr(res.error || "Gagal menyimpan profil.");
      return;
    }
    setMsg("Profil & alamat tersimpan diperbarui (otomatis terisi saat checkout).");
    setOpen(false);
    router.refresh();
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-600">
          {session.defaultAlamat ? (
            <span>
              Alamat tersimpan:{" "}
              <strong className="text-[#0F1E2E]">
                {session.defaultAlamat} ({session.defaultKecamatan})
              </strong>
            </span>
          ) : (
            <span>Belum ada alamat tersimpan untuk checkout cepat.</span>
          )}
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            setOpen((v) => !v);
            setMsg(null);
            setErr(null);
          }}
        >
          <Edit3 className="h-3.5 w-3.5" />
          {open ? "Tutup Editor Profil" : "Ubah Profil & Alamat"}
        </Button>
      </div>

      {msg && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#0E9F6E]">
          <CheckCircle2 className="h-4 w-4" />
          {msg}
        </p>
      )}

      {open && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-[#F6F8FA] p-4"
        >
          {err && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
              {err}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nama Lengkap
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nomor WhatsApp
              </label>
              <Input
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Kecamatan Default
            </label>
            <Select
              value={defaultKecamatan}
              onChange={(e) => setDefaultKecamatan(e.target.value)}
            >
              {serviceAreas.map((a) => (
                <option key={a.id} value={a.kecamatan}>
                  {a.kota} — {a.kecamatan}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Alamat Lengkap &amp; Patokan
            </label>
            <Textarea
              rows={2}
              value={defaultAlamat}
              onChange={(e) => setDefaultAlamat(e.target.value)}
              placeholder="Alamat pengiriman rutin Anda"
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={saving}>
              <Save className="h-3.5 w-3.5" />
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
