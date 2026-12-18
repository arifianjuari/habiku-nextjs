import type { AppSupabaseClient } from "@/lib/supabase/types";
import { DEFAULT_ENERGY_RATE_IDR } from "@/lib/energy";
import { goldEnergyPricesFromIdr } from "@/lib/gold/market-price";

export type ApplyGoldMarketPriceInput = {
  familyIds: string[];
  idrPerGram: number;
  quotedAt: string;
};

export type ApplyGoldMarketPriceResult =
  | { ok: true; updated: number }
  | { ok: false; error: string };

/**
 * Tulis harga emas (energi) untuk keluarga-keluarga tertentu dari acuan rupiah per gram.
 * Harga dihitung per kurs keluarga (konsep v2 · K1), jadi keluarga dengan kurs berbeda
 * mendapat harga energi berbeda untuk emas yang sama.
 *
 * Dipakai oleh cron harian (service role) dan aksi ortu (RLS: hanya keluarganya sendiri).
 */
export async function applyGoldMarketPrice(
  supabase: AppSupabaseClient,
  { familyIds, idrPerGram, quotedAt }: ApplyGoldMarketPriceInput,
): Promise<ApplyGoldMarketPriceResult> {
  if (familyIds.length === 0) return { ok: true, updated: 0 };
  if (!(idrPerGram > 0)) return { ok: false, error: "invalid_idr_per_gram" };

  const { data: rows, error: listError } = await supabase
    .from("family_settings")
    .select("family_id, energy_rate_idr")
    .in("family_id", familyIds);

  if (listError) return { ok: false, error: listError.message };

  const familiesByRate = new Map<number, string[]>();
  for (const row of rows ?? []) {
    const rate = row.energy_rate_idr ?? DEFAULT_ENERGY_RATE_IDR;
    familiesByRate.set(rate, [...(familiesByRate.get(rate) ?? []), row.family_id]);
  }

  const roundedIdrPerGram = Math.round(idrPerGram);
  // Sumber kurs memakai format RFC 1123; simpan sebagai ISO agar aman untuk timestamptz.
  const quotedDate = new Date(quotedAt);
  const updatedAt = Number.isNaN(quotedDate.getTime())
    ? new Date().toISOString()
    : quotedDate.toISOString();
  let updated = 0;
  for (const [rate, ids] of familiesByRate) {
    const prices = goldEnergyPricesFromIdr(roundedIdrPerGram, rate);
    const { error } = await supabase
      .from("family_settings")
      .update({
        gold_sell_price_energy: prices.sellPriceEnergy,
        gold_buy_price_energy: prices.buyPriceEnergy,
        gold_market_idr_per_gram: roundedIdrPerGram,
        gold_price_updated_at: updatedAt,
      })
      .in("family_id", ids);

    if (error) return { ok: false, error: error.message };
    updated += ids.length;
  }

  return { ok: true, updated };
}
