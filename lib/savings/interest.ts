import type { SavingsPocketRow } from "@/lib/savings/types";

/**
 * Bunga tabungan mengikuti cara bank: persen per tahun, dihitung dari saldo akhir
 * hari (÷ 365) dan dikreditkan sebulan sekali. Pecahan di bawah 1 ⚡ dibawa ke
 * bulan berikutnya. Lihat `accrue_savings_interest` di
 * supabase/migrations/20261220100000_realistic_savings_interest.sql.
 */

/** Plafon mutlak kolom `annual_interest_bps` / `max_annual_interest_bps` (1000 = 10%/tahun). */
export const ANNUAL_INTEREST_ABS_MAX_BPS = 1000;

/** Batas bawaan keluarga (600 = 6%/tahun). */
export const DEFAULT_FAMILY_MAX_ANNUAL_INTEREST_BPS = 600;

/** Saran bunga awal kantong baru, kisaran bank di Indonesia. */
export const SUGGESTED_FLEXIBLE_ANNUAL_BPS = 300;
export const SUGGESTED_TERM_ANNUAL_BPS = 425;

/** Horizon proyeksi UI kantong flexible (akrual SQL tidak dibatasi). */
export const FLEXIBLE_PROJECTION_MONTHS = 12;

const DAYS_PER_YEAR = 365;
const AVERAGE_DAYS_PER_MONTH = DAYS_PER_YEAR / 12;

export function interestProjectionLabel(months = FLEXIBLE_PROJECTION_MONTHS): string {
  return `perkiraan ${months} bln ke depan`;
}

/** Basis poin per tahun (300 = 3%/tahun). */
export function effectiveAnnualBps(pocket: Pick<SavingsPocketRow, "annual_interest_bps">): number {
  return Math.max(0, Math.floor(pocket.annual_interest_bps));
}

/**
 * Perkiraan total bunga ke depan, majemuk bulanan.
 *
 * Mengikuti mesin akrual: tiap bulan bunga = saldo × hari × bps ÷ 10.000 ÷ 365,
 * pecahan di bawah 1 ⚡ dibawa ke bulan berikutnya. Proyeksi memakai rata-rata
 * 30,4 hari per bulan dan saldo tetap (tanpa setoran atau penarikan baru).
 */
export function projectedInterestTotal(
  balance: number,
  pocket: Pick<SavingsPocketRow, "annual_interest_bps" | "interest_carry_milli" | "lock_months" | "pocket_type">,
  options?: { projectionMonths?: number },
): number {
  const annualBps = effectiveAnnualBps(pocket);
  const months =
    options?.projectionMonths ??
    (pocket.pocket_type === "term"
      ? (pocket.lock_months ?? 0)
      : FLEXIBLE_PROJECTION_MONTHS);

  if (months < 1 || annualBps < 1) return 0;

  let running = Math.max(0, Math.floor(balance));
  let carryMilli = Math.max(0, Math.floor(pocket.interest_carry_milli ?? 0));
  let total = 0;

  for (let month = 0; month < months; month += 1) {
    const milli =
      carryMilli + (running * AVERAGE_DAYS_PER_MONTH * annualBps * 1000) / (10000 * DAYS_PER_YEAR);
    const gain = Math.floor(milli / 1000);
    carryMilli = Math.floor(milli - gain * 1000);
    total += gain;
    running += gain;
  }

  return total;
}

/** Sisa bulan penuh sampai kunci deposito berakhir. */
export function monthsRemainingUntil(lockedUntil: string | null, from = new Date()): number {
  if (!lockedUntil) return 0;
  const end = new Date(lockedUntil);
  if (Number.isNaN(end.getTime()) || end <= from) return 0;
  const months =
    (end.getFullYear() - from.getFullYear()) * 12 + (end.getMonth() - from.getMonth());
  return Math.max(0, end.getDate() >= from.getDate() ? months : months - 1);
}

export function formatInterestBps(bps: number): string {
  const pct = bps / 100;
  const formatted =
    pct % 1 === 0
      ? pct.toFixed(0)
      : Math.round(pct * 100) % 10 === 0
        ? pct.toFixed(1)
        : pct.toFixed(2);
  return `${formatted}%`;
}

/** Nilai awal field bunga % — dari basis poin, tanpa artefak float. */
export function bpsToPercentInputValue(bps: number): string {
  if (bps <= 0) return "";
  const whole = Math.floor(bps / 100);
  const frac = bps % 100;
  if (frac === 0) return String(whole);
  if (frac % 10 === 0) return `${whole}.${frac / 10}`;
  return `${whole}.${String(frac).padStart(2, "0")}`;
}

export function sanitizeInterestPercentInput(raw: string, previous = ""): string {
  const normalized = raw.replace(",", ".");
  if (normalized === "") return "";
  if (/^\d*\.?\d{0,2}$/.test(normalized)) return normalized;
  return previous;
}

export function parseInterestPercentInput(
  raw: string,
  maxBps: number = ANNUAL_INTEREST_ABS_MAX_BPS,
): { ok: true; bps: number } | { ok: false; error: string } {
  const trimmed = raw.trim().replace(",", ".");
  const maxPct = maxBps / 100;

  if (!trimmed) {
    return { ok: true, bps: 0 };
  }

  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return { ok: false, error: "Bunga gunakan angka dengan maksimal 2 desimal." };
  }

  const pct = Number(trimmed);
  if (!Number.isFinite(pct) || pct < 0) {
    return { ok: false, error: "Bunga tidak boleh negatif." };
  }

  if (pct > maxPct) {
    return { ok: false, error: `Bunga maksimal ${maxPct}% per tahun.` };
  }

  return { ok: true, bps: Math.round(pct * 100) };
}
