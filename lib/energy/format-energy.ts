/** Angka energi dengan pemisah ribuan Indonesia: 7197 → "7.197". */
export function formatEnergy(value: number): string {
  return Math.round(value).toLocaleString("id-ID");
}
