import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { fetchEnergySummaryByProfile } from "@/lib/energy/energy-summary";
import {
  EMPTY_FAMILY_SHARED_GOAL,
  type FamilySharedGoal,
} from "@/lib/parent/family-shared-goal";
import type { ChildProfile, Goal } from "@/types/database";
import { childListError } from "@/lib/parent/child-list-error";
import { RPC } from "@/lib/database/rpc";
import { energyForSellMilli } from "@/lib/gold/units";

/** Rincian energi anak per tempat; sama dengan "Semua energimu" di beranda anak. */
export type ChildEnergyBreakdown = {
  wallet: number;
  goals: number;
  savings: number;
  /** Perkiraan nilai emas bila dijual hari ini (energi). */
  gold: number;
};

export type ParentDashboardChild = {
  child: ChildProfile;
  activeGoal: Goal | null;
  /** Jumlah semua tempat energi (dompet + target + tabungan + emas). */
  points: number;
  breakdown: ChildEnergyBreakdown;
};

export type ParentDashboardActivity = {
  id: string;
  status: string;
  completed_at: string;
  notes: string | null;
  profile_id: string;
  task: { title: string; reward_points: number; category: string } | null;
  child: { name: string } | null;
};

export type ParentHomeAggregates = {
  childrenWithData: ParentDashboardChild[];
  pendingCount: number;
  totalTasksCount: number;
  familyEnergy: number;
  activeGoalsCount: number;
  sharedFamilyGoal: FamilySharedGoal;
};

type ActivityRow = {
  id: string;
  status: string;
  completed_at: string;
  notes: string | null;
  profile_id: string;
  tasks:
    | { title: string; reward_points: number; category: string }
    | { title: string; reward_points: number; category: string }[]
    | null;
  child_profiles: { name: string } | { name: string }[] | null;
};

function mapActivityRows(rows: ActivityRow[]): ParentDashboardActivity[] {
  return rows.map((row) => {
    const taskRow = row.tasks;
    const childRow = row.child_profiles;
    const task = Array.isArray(taskRow) ? (taskRow[0] ?? null) : taskRow;
    const child = Array.isArray(childRow) ? (childRow[0] ?? null) : childRow;

    return {
      id: row.id,
      status: row.status,
      completed_at: row.completed_at,
      notes: row.notes,
      profile_id: row.profile_id,
      task,
      child,
    };
  });
}

type RpcCapable = {
  rpc: (
    fn: string,
    args: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

async function rpcNumber(supabase: unknown, fn: string, args: Record<string, unknown>) {
  const { data, error } = await (supabase as RpcCapable).rpc(fn, args);
  if (error) {
    console.error(`${fn}:`, error.message);
    return 0;
  }
  return typeof data === "number" ? data : Number(data ?? 0) || 0;
}

/**
 * Saldo tabungan dan emas per anak lewat fungsi saldo ledger
 * (bukan menjumlah baris, yang terpotong di max_rows).
 */
export async function fetchHoldingsByProfile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  childIds: string[],
): Promise<Map<string, { savings: number; goldMilli: number }>> {
  const result = new Map(childIds.map((id) => [id, { savings: 0, goldMilli: 0 }]));
  const { data: pockets, error } = await supabase
    .from("savings_pockets")
    .select("id, profile_id")
    .in("profile_id", childIds)
    .eq("is_active", true);
  if (error) console.error("fetchHoldingsByProfile pockets:", error.message);

  const [pocketBalances, goldBalances] = await Promise.all([
    Promise.all(
      (pockets ?? []).map(async (pocket) => ({
        profileId: pocket.profile_id,
        balance: await rpcNumber(supabase, RPC.computeSavingsPocketBalance, { p_pocket_id: pocket.id }),
      })),
    ),
    Promise.all(
      childIds.map(async (id) => ({
        profileId: id,
        milli: await rpcNumber(supabase, RPC.computeGoldBalance, { p_profile_id: id }),
      })),
    ),
  ]);

  for (const { profileId, balance } of pocketBalances) {
    const row = result.get(profileId);
    if (row) row.savings += balance;
  }
  for (const { profileId, milli } of goldBalances) {
    const row = result.get(profileId);
    if (row) row.goldMilli = milli;
  }
  return result;
}

/** Rincian energi satu anak: dompet, target, tabungan, dan nilai jual emas (≈ ⚡). */
export function buildEnergyBreakdown(
  summary: { wallet: number; total: number } | undefined,
  holdings: { savings: number; goldMilli: number } | undefined,
  goldBuyPrice: number,
): ChildEnergyBreakdown {
  const wallet = summary?.wallet ?? 0;
  return {
    wallet,
    goals: Math.max(0, (summary?.total ?? 0) - wallet),
    savings: holdings?.savings ?? 0,
    gold:
      holdings && holdings.goldMilli > 0 && goldBuyPrice > 0
        ? energyForSellMilli(holdings.goldMilli, goldBuyPrice)
        : 0,
  };
}

export function sumEnergyBreakdown(b: ChildEnergyBreakdown): number {
  return b.wallet + b.goals + b.savings + b.gold;
}

/** Daftar anak keluarga — deduplikasi per-request. */
export const getFamilyChildren = cache(async (familyId: string): Promise<ChildProfile[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("child_profiles")
    .select("*")
    .eq("family_id", familyId)
    .is("archived_at", null)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw childListError(error);
  return data ?? [];
});

export const getFamilyChildIds = cache(async (familyId: string): Promise<string[]> => {
  const children = await getFamilyChildren(familyId);
  return children.map((c) => c.id);
});

/** Ringkasan hero + carousel anak (tanpa feed aktivitas). */
export const getFamilyAggregates = cache(
  async (familyId: string): Promise<ParentHomeAggregates> => {
    const children = await getFamilyChildren(familyId);
    const childIds = children.map((c) => c.id);

    if (childIds.length === 0) {
      return {
        childrenWithData: [],
        pendingCount: 0,
        totalTasksCount: 0,
        familyEnergy: 0,
        activeGoalsCount: 0,
        sharedFamilyGoal: EMPTY_FAMILY_SHARED_GOAL,
      };
    }

    const supabase = await createClient();

    const [
      activeGoalsResult,
      energyByProfile,
      pendingResult,
      tasksResult,
      settingsResult,
      holdingsByProfile,
    ] = await Promise.all([
        supabase
          .from("goals")
          .select("*")
          .in("profile_id", childIds)
          .eq("status", "active")
          .order("created_at", { ascending: true }),
        // Dijumlah di DB: menarik baris ledger terpotong di max_rows (1000).
        fetchEnergySummaryByProfile(supabase, childIds),
        supabase
          .from("task_history")
          .select("*", { count: "exact", head: true })
          .in("profile_id", childIds)
          .eq("status", "pending"),
        supabase
          .from("tasks")
          .select("*", { count: "exact", head: true })
          .in("profile_id", childIds),
        supabase
          .from("family_settings")
          .select(
            "shared_family_goal_title, shared_family_goal_target_points, shared_family_goal_celebration_dismissed, gold_buy_price_energy",
          )
          .eq("family_id", familyId)
          .maybeSingle(),
        fetchHoldingsByProfile(supabase, childIds),
      ]);

    const activeGoalsByProfile = new Map<string, Goal>();
    let activeGoalsCount = 0;

    for (const goal of activeGoalsResult.data ?? []) {
      activeGoalsCount += 1;
      if (!activeGoalsByProfile.has(goal.profile_id)) {
        activeGoalsByProfile.set(goal.profile_id, goal);
      }
    }

    const goldBuyPrice = Number(
      (settingsResult.data as { gold_buy_price_energy?: number | null } | null)?.gold_buy_price_energy ?? 0,
    );

    const childrenWithData: ParentDashboardChild[] = children.map((child) => {
      const breakdown = buildEnergyBreakdown(
        energyByProfile.get(child.id),
        holdingsByProfile.get(child.id),
        goldBuyPrice,
      );
      return {
        child,
        activeGoal: activeGoalsByProfile.get(child.id) ?? null,
        points: sumEnergyBreakdown(breakdown),
        breakdown,
      };
    });

    // Energi keluarga tetap dompet + target (dipakai target bersama yang dibekukan).
    const familyEnergy = childIds.reduce(
      (sum, id) => sum + (energyByProfile.get(id)?.total ?? 0),
      0,
    );
    const familyEarnEnergy = childIds.reduce(
      (sum, id) => sum + (energyByProfile.get(id)?.earn ?? 0),
      0,
    );

    if (settingsResult.error) {
      console.error("getFamilyAggregates family_settings:", settingsResult.error);
    }

    const settings = settingsResult.error ? null : settingsResult.data;

    const sharedFamilyGoal: FamilySharedGoal = {
      title: settings?.shared_family_goal_title ?? null,
      targetPoints: settings?.shared_family_goal_target_points ?? null,
      celebrationDismissed: settings?.shared_family_goal_celebration_dismissed ?? false,
      familyEarnEnergy,
    };

    return {
      childrenWithData,
      pendingCount: pendingResult.count ?? 0,
      totalTasksCount: tasksResult.count ?? 0,
      familyEnergy,
      activeGoalsCount,
      sharedFamilyGoal,
    };
  },
);

/** Feed aktivitas terbaru — di-fetch terpisah agar bisa di-stream. */
export const getFamilyRecentActivities = cache(
  async (familyId: string): Promise<ParentDashboardActivity[]> => {
    const children = await getFamilyChildren(familyId);
    const childIds = children.map((c) => c.id);

    if (childIds.length === 0) return [];

    const supabase = await createClient();
    const { data } = await supabase
      .from("task_history")
      .select(
        `
        id,
        status,
        completed_at,
        notes,
        profile_id,
        tasks (title, reward_points, category),
        child_profiles (name)
      `,
      )
      .in("profile_id", childIds)
      .order("completed_at", { ascending: false })
      .limit(6);

    return mapActivityRows((data || []) as ActivityRow[]);
  },
);
