import type { AppSupabaseClient } from "@/lib/supabase/types";
import { fetchEnergySummaryByProfile } from "@/lib/energy/energy-summary";

export const SHARED_FAMILY_GOAL_MIN_TARGET = 10;
export const SHARED_FAMILY_GOAL_MAX_TARGET = 999_999;
export const SHARED_FAMILY_GOAL_MAX_TITLE_LENGTH = 80;

export type FamilySharedGoal = {
  title: string | null;
  targetPoints: number | null;
  celebrationDismissed: boolean;
  familyEarnEnergy: number;
};

export const EMPTY_FAMILY_SHARED_GOAL: FamilySharedGoal = {
  title: null,
  targetPoints: null,
  celebrationDismissed: false,
  familyEarnEnergy: 0,
};

export function isSharedFamilyGoalActive(goal: FamilySharedGoal): boolean {
  const title = goal.title?.trim();
  return (
    !!title &&
    goal.targetPoints != null &&
    goal.targetPoints >= SHARED_FAMILY_GOAL_MIN_TARGET &&
    goal.targetPoints <= SHARED_FAMILY_GOAL_MAX_TARGET
  );
}

export function getSharedFamilyGoalPercent(
  familyEarnEnergy: number,
  targetPoints: number,
): number {
  if (targetPoints <= 0) return 0;
  return Math.min(100, Math.round((familyEarnEnergy / targetPoints) * 100));
}

export function shouldCelebrateSharedFamilyGoal(goal: FamilySharedGoal): boolean {
  if (!isSharedFamilyGoalActive(goal) || goal.targetPoints == null) return false;
  return goal.familyEarnEnergy >= goal.targetPoints && !goal.celebrationDismissed;
}

/** Muat milestone keluarga. Total earn dijumlah di DB (bukan baris ledger yang bisa terpotong). */
export async function fetchFamilySharedGoal(
  familyId: string,
  supabase: AppSupabaseClient,
  options?: {
    childIds?: string[];
    settingsRow?: {
      shared_family_goal_title?: string | null;
      shared_family_goal_target_points?: number | null;
      shared_family_goal_celebration_dismissed?: boolean;
    } | null;
  },
): Promise<FamilySharedGoal> {
  let childIds = options?.childIds;

  if (!childIds) {
    const { data: children } = await supabase
      .from("child_profiles")
      .select("id")
      .eq("family_id", familyId)
      .is("archived_at", null);

    childIds = (children as { id: string }[] | null)?.map((c) => c.id) ?? [];
  }

  if (childIds.length === 0) {
    return EMPTY_FAMILY_SHARED_GOAL;
  }

  const [energyByProfile, settingsResult] = await Promise.all([
    fetchEnergySummaryByProfile(supabase, childIds),
    options?.settingsRow !== undefined
      ? Promise.resolve({ data: options.settingsRow, error: null })
      : supabase
          .from("family_settings")
          .select(
            "shared_family_goal_title, shared_family_goal_target_points, shared_family_goal_celebration_dismissed",
          )
          .eq("family_id", familyId)
          .maybeSingle(),
  ]);

  if (settingsResult.error) {
    console.error("fetchFamilySharedGoal settings:", settingsResult.error);
  }

  const settings = settingsResult.error
    ? null
    : (settingsResult.data as {
        shared_family_goal_title: string | null;
        shared_family_goal_target_points: number | null;
        shared_family_goal_celebration_dismissed: boolean;
      } | null);

  return {
    title: settings?.shared_family_goal_title ?? null,
    targetPoints: settings?.shared_family_goal_target_points ?? null,
    celebrationDismissed: settings?.shared_family_goal_celebration_dismissed ?? false,
    familyEarnEnergy: childIds.reduce(
      (sum, id) => sum + (energyByProfile.get(id)?.earn ?? 0),
      0,
    ),
  };
}
