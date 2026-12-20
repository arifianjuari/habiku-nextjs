import { createClient } from "@/lib/supabase/server";
import { fetchFamilyChildren } from "@/lib/parent/fetch-family-page-data";
import { enrichPockets } from "@/lib/savings/enrich-pockets";
import { DEFAULT_FAMILY_MAX_ANNUAL_INTEREST_BPS } from "@/lib/savings/interest";
import {
  emptyParentGoldSavingsData,
  fetchParentGoldSavingsData,
  fetchChildGoldSavingsData,
  type FamilyGoldSettingsRow,
} from "@/lib/gold/fetch-gold";
import type {
  ChildSavingsData,
  GoalClaimPending,
  ParentSavingsData,
  SavingsPocketRow,
  SavingsPocketWithBalance,
  SavingsWithdrawPending,
} from "@/lib/savings/types";
import { RPC } from "@/lib/database/rpc";

type SupabaseServer = Awaited<ReturnType<typeof createClient>>;

async function rpcNumber(
  supabase: SupabaseServer,
  fn: string,
  args: Record<string, unknown>,
): Promise<number> {
  const { data, error } = await (supabase as unknown as {
    rpc: (
      name: string,
      args: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
  }).rpc(fn, args);

  if (error || typeof data !== "number") return 0;
  return data;
}

/** Konsep v2 · K9: yang bisa ditabung = saldo dompet (baris ledger tanpa goal_id). */
function buildSavableByProfile(
  profileIds: string[],
  walletRows: { profile_id: string; amount: number }[] | null,
): Record<string, number> {
  const savableByProfile = Object.fromEntries(profileIds.map((id) => [id, 0]));

  for (const row of walletRows ?? []) {
    savableByProfile[row.profile_id] = (savableByProfile[row.profile_id] ?? 0) + row.amount;
  }

  return savableByProfile;
}

export async function fetchParentSavingsData(
  familyId: string,
): Promise<ParentSavingsData> {
  const supabase = await createClient();

  const [children, settingsResult] = await Promise.all([
    fetchFamilyChildren(familyId),
    supabase
      .from("family_settings")
      .select("savings_enabled, goal_save_enabled, savings_interest_enabled, max_annual_interest_bps, gold_savings_enabled, gold_sell_price_energy, gold_buy_price_energy, gold_unit_label, gold_follow_market, energy_rate_idr, gold_market_idr_per_gram, gold_price_updated_at")
      .eq("family_id", familyId)
      .maybeSingle(),
  ]);

  const profileIds = children.map((c) => c.id);
  const settingsRow = settingsResult.data;
  const savingsEnabled = settingsRow?.savings_enabled ?? true;
  const goalSaveEnabled = settingsRow?.goal_save_enabled ?? true;
  const savingsInterestEnabled = settingsRow?.savings_interest_enabled ?? true;
  const maxAnnualInterestBps = settingsRow?.max_annual_interest_bps ?? DEFAULT_FAMILY_MAX_ANNUAL_INTEREST_BPS;
  const goldEnabled = settingsRow?.gold_savings_enabled ?? false;

  const emptyGold = emptyParentGoldSavingsData(settingsRow, profileIds);

  const empty: ParentSavingsData = {
    children: [],
    pocketsByProfile: {},
    savableByProfile: {},
    pendingWithdrawals: [],
    pendingGoalClaims: [],
    savingsEnabled,
    goalSaveEnabled,
    savingsInterestEnabled,
    maxAnnualInterestBps,
    gold: emptyGold,
  };

  if (profileIds.length === 0) return { ...empty, children };

  const [enriched, pendingResult, claimsResult, walletRowsResult, gold] = await Promise.all([
    Promise.resolve(
      supabase
        .from("savings_pockets")
        .select("*")
        .in("profile_id", profileIds)
        .eq("is_active", true)
        .order("created_at", { ascending: false }),
    ).then((pocketsResult) =>
      enrichPockets(supabase, (pocketsResult.data ?? []) as SavingsPocketRow[]),
    ),
    supabase
      .from("savings_transactions")
      .select(
        "id, pocket_id, profile_id, amount, note, created_at, savings_pockets(name, emoji), child_profiles(name)",
      )
      .in("profile_id", profileIds)
      .eq("kind", "withdraw")
      .eq("withdraw_status", "pending")
      .order("created_at", { ascending: false }),
    supabase
      .from("goal_claim_requests")
      .select(
        "id, goal_id, profile_id, created_at, goals(title, current_hp), child_profiles(name)",
      )
      .in("profile_id", profileIds)
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
    supabase
      .from("point_ledger")
      .select("profile_id, amount")
      .in("profile_id", profileIds)
      .is("goal_id", null),
    goldEnabled
      ? fetchParentGoldSavingsData(supabase, familyId, profileIds, settingsRow)
      : Promise.resolve(emptyGold),
  ]);

  const pocketsByProfile = profileIds.reduce<Record<string, SavingsPocketWithBalance[]>>(
    (acc, id) => {
      acc[id] = enriched.filter((p) => p.profile_id === id);
      return acc;
    },
    {},
  );

  const savableByProfile = buildSavableByProfile(
    profileIds,
    (walletRowsResult.data ?? []) as { profile_id: string; amount: number }[],
  );

  const pendingWithdrawals: SavingsWithdrawPending[] = (
    pendingResult.data ?? []
  ).map((row) => {
    const r = row as {
      id: string;
      pocket_id: string;
      profile_id: string;
      amount: number;
      note: string | null;
      created_at: string;
      savings_pockets: { name: string; emoji: string } | { name: string; emoji: string }[] | null;
      child_profiles: { name: string } | { name: string }[] | null;
    };
    const pocket = Array.isArray(r.savings_pockets)
      ? r.savings_pockets[0]
      : r.savings_pockets;
    const child = Array.isArray(r.child_profiles)
      ? r.child_profiles[0]
      : r.child_profiles;
    return {
      id: r.id,
      pocket_id: r.pocket_id,
      profile_id: r.profile_id,
      amount: r.amount,
      note: r.note,
      created_at: r.created_at,
      pocket_name: pocket?.name ?? "Kantong",
      pocket_emoji: pocket?.emoji ?? "🐷",
      child_name: child?.name ?? "Anak",
    };
  });

  const pendingGoalClaims: GoalClaimPending[] = (claimsResult.data ?? []).map((row) => {
    const r = row as {
      id: string;
      goal_id: string;
      profile_id: string;
      created_at: string;
      goals: { title: string; current_hp: number } | { title: string; current_hp: number }[] | null;
      child_profiles: { name: string } | { name: string }[] | null;
    };
    const goal = Array.isArray(r.goals) ? r.goals[0] : r.goals;
    const child = Array.isArray(r.child_profiles) ? r.child_profiles[0] : r.child_profiles;
    return {
      id: r.id,
      goal_id: r.goal_id,
      profile_id: r.profile_id,
      goal_title: goal?.title ?? "Target",
      amount: goal?.current_hp ?? 0,
      child_name: child?.name ?? "Anak",
      created_at: r.created_at,
    };
  });

  return {
    children,
    pocketsByProfile,
    savableByProfile,
    pendingWithdrawals,
    pendingGoalClaims,
    savingsEnabled,
    goalSaveEnabled,
    savingsInterestEnabled,
    maxAnnualInterestBps,
    gold,
  };
}

export async function fetchChildSavingsData(
  profileId: string,
  familyId: string,
): Promise<ChildSavingsData> {
  const supabase = await createClient();

  // Satu query family_settings dibagi ke fetch gold — hindari duplikat + waterfall.
  const settingsPromise = Promise.resolve(
    supabase
      .from("family_settings")
      .select("savings_enabled, goal_save_enabled, gold_savings_enabled, gold_sell_price_energy, gold_buy_price_energy, gold_unit_label")
      .eq("family_id", familyId)
      .maybeSingle(),
  );

  const [enriched, settingsResult, savableBalance, walletBalance, gold] = await Promise.all([
    Promise.resolve(
      supabase
        .from("savings_pockets")
        .select("*")
        .eq("profile_id", profileId)
        .eq("is_active", true)
        .order("created_at", { ascending: false }),
    ).then((pocketsResult) =>
      enrichPockets(supabase, (pocketsResult.data ?? []) as SavingsPocketRow[]),
    ),
    settingsPromise,
    rpcNumber(supabase, RPC.computeSavableGoalEnergy, { p_profile_id: profileId }),
    rpcNumber(supabase, RPC.computeWalletBalance, { p_profile_id: profileId }),
    settingsPromise.then((settingsResult) =>
      fetchChildGoldSavingsData(
        supabase,
        profileId,
        familyId,
        (settingsResult.data ?? null) as FamilyGoldSettingsRow | null,
      ),
    ),
  ]);

  return {
    pockets: enriched,
    savableBalance,
    walletBalance,
    savingsEnabled: settingsResult.data?.savings_enabled ?? true,
    goalSaveEnabled: settingsResult.data?.goal_save_enabled ?? true,
    gold,
  };
}
