/**
 * Satu-satunya istilah untuk nilai milik anak adalah "energi ⚡" (konsep v2 · K1).
 * Jangan menampilkan "poin", "E", atau "HP" di UI; pakai helper di sini.
 */

export const ENERGY_SYMBOL = "⚡";
export const ENERGY_LABEL = "energi";

/** Misi bernilai 0 ⚡ disepakati keluarga sebagai tugas tanpa bayaran (K4). */
export function isUnpaidReward(amount: number | null | undefined): boolean {
  return !amount || amount <= 0;
}

/** "12 ⚡" — jumlah energi (saldo, harga, target). */
export function formatEnergy(amount: number): string {
  return `${amount.toLocaleString("id-ID")} ${ENERGY_SYMBOL}`;
}

/** "+5 ⚡" untuk misi berbayar, "Tanpa energi" untuk misi 0 ⚡. */
export function formatEnergyReward(amount: number | null | undefined): string {
  if (isUnpaidReward(amount)) return "Tanpa energi";
  return `+${formatEnergy(amount as number)}`;
}

/** Kurs bawaan (rupiah per 1 ⚡) — sama dengan perilaku sebelum kurs bisa diatur. */
export const DEFAULT_ENERGY_RATE_IDR = 1000;
export const MIN_ENERGY_RATE_IDR = 1;
export const MAX_ENERGY_RATE_IDR = 1_000_000;

export function formatRupiah(amount: number): string {
  return `Rp${Math.round(amount).toLocaleString("id-ID")}`;
}

export function parseEnergyRateIdr(input: unknown): number | null {
  const value = typeof input === "number" ? input : Number(String(input ?? "").trim());
  if (!Number.isInteger(value)) return null;
  if (value < MIN_ENERGY_RATE_IDR || value > MAX_ENERGY_RATE_IDR) return null;
  return value;
}
