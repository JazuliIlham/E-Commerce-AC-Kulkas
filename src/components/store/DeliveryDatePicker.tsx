"use client";

import React from "react";
import { Calendar, Clock } from "lucide-react";
import type { DeliveryDateOption } from "@/lib/shipping";
import { cn } from "@/lib/utils";

export function DeliveryDatePicker({
  options,
  value,
  onChange,
  cutoffPassed,
  wibTimeLabel,
  dateCounts = {},
  maxDailyDeliveries = 5,
}: {
  options: DeliveryDateOption[];
  value: string;
  onChange: (dateValue: string) => void;
  cutoffPassed: boolean;
  wibTimeLabel: string;
  dateCounts?: Record<string, number>;
  maxDailyDeliveries?: number;
}) {
  return (
    <div className="space-y-3">
      <div
        className={cn(
          "flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs",
          cutoffPassed
            ? "border-amber-200 bg-amber-50 text-amber-900"
            : "border-blue-200 bg-blue-50 text-[#0F1E2E]"
        )}
      >
        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
        <div>
          <p className="font-semibold">
            Waktu server saat ini: {wibTimeLabel} WIB
          </p>
          <p className="mt-0.5 text-slate-600">
            {cutoffPassed
              ? "Sudah melewati batas operasional pukul 15.00 WIB, sehingga jadwal paling cepat dimulai dari H+2."
              : "Pesanan sebelum pukul 15.00 WIB dapat memilih pengiriman mulai besok (H+1) hingga H+7."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {options.map((opt) => {
          const used = dateCounts[opt.value] || 0;
          const remaining = Math.max(0, maxDailyDeliveries - used);
          const isFull = remaining === 0;
          const selected = value === opt.value && !isFull;

          return (
            <button
              key={opt.value}
              type="button"
              disabled={isFull}
              onClick={() => onChange(opt.value)}
              className={cn(
                "flex flex-col items-start rounded-xl border p-3 text-left transition-colors",
                isFull
                  ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-60"
                  : selected
                    ? "cursor-pointer border-[#0066CC] bg-blue-50/70 ring-1 ring-[#0066CC]"
                    : "cursor-pointer border-[#DBE3EC] bg-white hover:border-slate-300"
              )}
            >
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0066CC]">
                <Calendar className="h-3 w-3" />
                H+{opt.dayOffset}
              </span>
              <span className="mt-1 text-xs font-bold text-[#0F1E2E]">
                {opt.shortLabel}
              </span>
              <span
                className={cn(
                  "mt-1 text-[10px] font-semibold",
                  isFull ? "text-red-600" : "text-[#0E9F6E]"
                )}
              >
                {isFull ? "Kuota Penuh" : `Sisa ${remaining} slot`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
