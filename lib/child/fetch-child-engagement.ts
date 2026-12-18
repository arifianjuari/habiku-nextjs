import { createClient } from "@/lib/supabase/client";
import type { AppSupabaseClient } from "@/lib/supabase/types";
import {
  DEFAULT_CHILD_ENGAGEMENT_SETTINGS,
  type ChildEngagementData,
  type ChildEngagementSettings,
  type DailyTip,
  type GoalCountdownRow,
} from "@/lib/child/engagement-types";

type FamilyEngagementSettingsRow = {
  micro_anim_enabled?: boolean;
  daily_tip_enabled?: boolean;
  family_garden_enabled?: boolean;
};

function callProfileRpc(supabase: AppSupabaseClient, fn: string, profileId: string) {
  const client = supabase as unknown as {
    rpc: (
      name: string,
      args: { p_profile_id: string },
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
  };
  return client.rpc(fn, { p_profile_id: profileId });
}

export async function fetchChildEngagement(
  profileId: string,
  familyId: string,
  supabase?: AppSupabaseClient,
  options?: { settingsRow?: FamilyEngagementSettingsRow | null },
): Promise<ChildEngagementData> {
  if (!familyId) {
    return {
      personalStickyMessage: null,
      familyBroadcastMessage: null,
      stickyMessage: null,
      dailyTip: null,
      goalCountdowns: [],
      settings: { ...DEFAULT_CHILD_ENGAGEMENT_SETTINGS },
    };
  }

  const client = supabase ?? createClient();

  const [settingsResult, tipResult, countdownResult] = await Promise.all([
    options?.settingsRow !== undefined
      ? Promise.resolve({ data: options.settingsRow, error: null })
      : client
          .from("family_settings")
          .select(
            "micro_anim_enabled, daily_tip_enabled, family_garden_enabled",
          )
          .eq("family_id", familyId)
          .maybeSingle(),
    callProfileRpc(client, "pick_daily_tip", profileId),
    callProfileRpc(client, "compute_goal_countdown", profileId),
  ]);

  const settingsRow = settingsResult.data as {
    micro_anim_enabled?: boolean;
    daily_tip_enabled?: boolean;
    family_garden_enabled?: boolean;
  } | null;

  const settings: ChildEngagementSettings = {
    microAnimEnabled:
      settingsRow?.micro_anim_enabled ?? DEFAULT_CHILD_ENGAGEMENT_SETTINGS.microAnimEnabled,
    dailyTipEnabled:
      settingsRow?.daily_tip_enabled ?? DEFAULT_CHILD_ENGAGEMENT_SETTINGS.dailyTipEnabled,
    familyGardenEnabled:
      settingsRow?.family_garden_enabled ??
      DEFAULT_CHILD_ENGAGEMENT_SETTINGS.familyGardenEnabled,
  };

  let dailyTip: DailyTip | null = null;
  if (settings.dailyTipEnabled && !tipResult.error) {
    const rows = tipResult.data as { emoji: string; title: string; body: string }[] | null;
    if (rows?.[0]) {
      dailyTip = { emoji: rows[0].emoji, title: rows[0].title, body: rows[0].body };
    }
  }

  const goalCountdowns: GoalCountdownRow[] = [];
  if (!countdownResult.error && Array.isArray(countdownResult.data)) {
    for (const row of countdownResult.data as {
      goal_id: string;
      title: string;
      current_hp: number;
      target_hp: number;
      days_left: number;
      near_deadline: boolean;
    }[]) {
      goalCountdowns.push({
        goalId: row.goal_id,
        title: row.title,
        currentHp: row.current_hp,
        targetHp: row.target_hp,
        daysLeft: row.days_left,
        nearDeadline: row.near_deadline,
      });
    }
  }

  return {
    personalStickyMessage: null,
    familyBroadcastMessage: null,
    stickyMessage: null,
    dailyTip,
    goalCountdowns,
    settings,
  };
}
