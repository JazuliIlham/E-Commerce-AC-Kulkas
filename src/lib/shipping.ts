import {
  INITIAL_SERVICE_AREAS,
  STORE_CONFIG,
  type ServiceAreaConfig,
} from "@/config/store";
import type { ServiceArea } from "@/types/database.types";

export interface DeliveryDateOption {
  value: string; // YYYY-MM-DD
  label: string;
  shortLabel: string;
  dayOffset: number;
}

export interface WibClockParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  dateStr: string; // YYYY-MM-DD
}

/**
 * Mengambil tanggal dan jam saat ini pada zona waktu server WIB (Asia/Jakarta),
 * independen terhadap timezone OS server.
 */
export function getWibClock(now: Date = new Date()): WibClockParts {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: STORE_CONFIG.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const pick = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);

  const year = pick("year");
  const month = pick("month");
  const day = pick("day");
  let hour = pick("hour");
  if (hour === 24) hour = 0;
  const minute = pick("minute");

  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    year,
    month,
    day,
    hour,
    minute,
    dateStr: `${year}-${pad(month)}-${pad(day)}`,
  };
}

export function isCutoffPassedWib(now: Date = new Date()): boolean {
  const { hour } = getWibClock(now);
  return hour >= STORE_CONFIG.cutoffHourWib;
}

function addDaysToYmd(year: number, month: number, day: number, offset: number): string {
  const utc = new Date(Date.UTC(year, month - 1, day + offset, 12, 0, 0));
  const y = utc.getUTCFullYear();
  const m = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const d = String(utc.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDateOptionLabel(ymd: string): { label: string; shortLabel: string } {
  const [y, m, d] = ymd.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));

  const label = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: STORE_CONFIG.timezone,
  }).format(utc);

  const shortLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: STORE_CONFIG.timezone,
  }).format(utc);

  return { label, shortLabel };
}

/**
 * Menghasilkan daftar tanggal pengiriman yang sah (H+1 s/d H+7).
 * Setelah pukul 15.00 WIB, H+1 ditutup sehingga tanggal paling cepat adalah H+2.
 * Dipakai bersama oleh DeliveryDatePicker (UI) dan actions/checkout.ts (server validation).
 */
export function getAvailableDeliveryDates(
  now: Date = new Date()
): DeliveryDateOption[] {
  const wib = getWibClock(now);
  const cutoffPassed = wib.hour >= STORE_CONFIG.cutoffHourWib;
  const minOffset = cutoffPassed
    ? STORE_CONFIG.minDeliveryOffsetDays + 1
    : STORE_CONFIG.minDeliveryOffsetDays;
  const maxOffset = STORE_CONFIG.maxDeliveryOffsetDays;

  const options: DeliveryDateOption[] = [];
  for (let offset = minOffset; offset <= maxOffset; offset++) {
    const value = addDaysToYmd(wib.year, wib.month, wib.day, offset);
    const { label, shortLabel } = formatDateOptionLabel(value);
    options.push({
      value,
      label,
      shortLabel,
      dayOffset: offset,
    });
  }

  return options;
}

export function validateDeliveryDate(
  dateStr: string,
  now: Date = new Date()
): { valid: true } | { valid: false; reason: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { valid: false, reason: "Format tanggal kirim tidak valid." };
  }

  const allowed = getAvailableDeliveryDates(now);
  const found = allowed.some((opt) => opt.value === dateStr);
  if (!found) {
    const cutoffPassed = isCutoffPassedWib(now);
    const minDay = cutoffPassed ? "H+2 (karena melewati batas pukul 15.00 WIB)" : "H+1";
    return {
      valid: false,
      reason: `Tanggal kirim di luar jadwal operasional. Pilih tanggal antara ${minDay} hingga H+7.`,
    };
  }

  return { valid: true };
}

export function resolveServiceArea(
  kecamatan: string,
  areas: Array<ServiceArea | ServiceAreaConfig> = INITIAL_SERVICE_AREAS
): (ServiceArea | ServiceAreaConfig) | null {
  const normalized = kecamatan.trim().toLowerCase();
  if (!normalized) return null;
  return (
    areas.find(
      (a) => a.aktif && a.kecamatan.trim().toLowerCase() === normalized
    ) ?? null
  );
}
