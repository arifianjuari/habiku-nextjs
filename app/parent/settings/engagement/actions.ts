"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { parseEnergyRateIdr } from "@/lib/energy";
import { applyGoldMarketPrice } from "@/lib/gold/apply-market-price";
import { fetchMarketGoldQuote } from "@/lib/gold/fetch-market-quote";
import { ANNUAL_INTEREST_ABS_MAX_BPS } from "@/lib/savings/interest";

export type FamilySettingsInput = {
  microAnimEnabled: boolean;
  dailyTipEnabled: boolean;
  familyGardenEnabled: boolean;
  savingsEnabled: boolean;
  goalSaveEnabled: boolean;
  savingsInterestEnabled: boolean;
  /** Batas bunga kantong per tahun (basis poin, 0–1000). */
  maxAnnualInterestBps: number;
  goldSavingsEnabled: boolean;
  energyRateIdr: number;
};

export async function updateFamilySettingsAction({
  microAnimEnabled,
  dailyTipEnabled,
  familyGardenEnabled,
  savingsEnabled,
  goalSaveEnabled,
  savingsInterestEnabled,
  maxAnnualInterestBps,
  goldSavingsEnabled,
  energyRateIdr,
}: FamilySettingsInput) {
  const rate = parseEnergyRateIdr(energyRateIdr);
  if (rate === null) {
    return { error: "Kurs energi harus angka bulat Rp1 sampai Rp1.000.000." };
  }

  if (
    !Number.isInteger(maxAnnualInterestBps) ||
    maxAnnualInterestBps < 0 ||
    maxAnnualInterestBps > ANNUAL_INTEREST_ABS_MAX_BPS
  ) {
    return {
      error: `Batas bunga harus 0–${ANNUAL_INTEREST_ABS_MAX_BPS / 100}% per tahun.`,
    };
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Belum terautentikasi." };
  }

  const { data: account, error: accountError } = await supabase
    .from("accounts")
    .select("family_id")
    .eq("id", user.id)
    .single();

  if (accountError || !account?.family_id) {
    return { error: "Keluarga tidak ditemukan." };
  }

  const { data: previous } = await supabase
    .from("family_settings")
    .select("energy_rate_idr, gold_savings_enabled, gold_market_idr_per_gram, gold_price_updated_at")
    .eq("family_id", account.family_id)
    .maybeSingle();

  const { error } = await supabase
    .from("family_settings")
    .update({
      micro_anim_enabled: microAnimEnabled,
      daily_tip_enabled: dailyTipEnabled,
      family_garden_enabled: familyGardenEnabled,
      savings_enabled: savingsEnabled,
      goal_save_enabled: goalSaveEnabled,
      savings_interest_enabled: savingsInterestEnabled,
      max_annual_interest_bps: maxAnnualInterestBps,
      gold_savings_enabled: goldSavingsEnabled,
      energy_rate_idr: rate,
      updated_by: user.id,
    })
    .eq("family_id", account.family_id);

  if (error) {
    console.error("Error updating family settings:", error);
    return { error: error.message || "Gagal menyimpan pengaturan." };
  }

  // Harga emas (energi per gram) bergantung pada kurs. Hitung ulang saat kurs berubah
  // atau emas baru diaktifkan, agar anak tidak bertransaksi dengan harga kurs lama.
  let warning: string | undefined;
  const rateChanged = previous?.energy_rate_idr !== rate;
  const goldJustEnabled = goldSavingsEnabled && !previous?.gold_savings_enabled;
  if (goldSavingsEnabled && (rateChanged || goldJustEnabled)) {
    let idrPerGram = previous?.gold_market_idr_per_gram ?? null;
    let quotedAt = previous?.gold_price_updated_at ?? new Date().toISOString();
    if (!idrPerGram || goldJustEnabled) {
      try {
        const quote = await fetchMarketGoldQuote();
        idrPerGram = quote.idrPerGram;
        quotedAt = quote.quotedAt;
      } catch {
        // Tetap pakai acuan tersimpan bila ada.
      }
    }

    const result = idrPerGram
      ? await applyGoldMarketPrice(supabase, {
          familyIds: [account.family_id],
          idrPerGram,
          quotedAt,
        })
      : null;
    if (!result?.ok) {
      warning =
        "Harga emas belum bisa dihitung ulang (harga pasar tidak tersedia). Buka Tabungan lalu tekan Perbarui harga pasar.";
    }
  }

  revalidatePath("/parent/settings/engagement");
  revalidatePath("/parent/savings");
  revalidatePath("/child/savings");
  revalidatePath("/child/home");
  revalidatePath("/child/targets");
  return { success: true, warning };
}

export async function savePushSubscriptionAction(token: string) {
  if (!token) {
    return { error: "Token push wajib diisi." };
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Belum terautentikasi." };
  }

  const { error } = await supabase.from("account_push_tokens").upsert(
    {
      account_id: user.id,
      expo_push_token: token,
      platform: "web_pwa",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "account_id" },
  );

  if (error) {
    console.error("Error saving push subscription token:", error);
    return { error: error.message || "Gagal menyimpan token notifikasi." };
  }

  return { success: true };
}
