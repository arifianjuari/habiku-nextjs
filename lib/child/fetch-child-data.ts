import { loadStickyMessages } from "@/lib/child/load-sticky-messages";
import { createClient } from "@/lib/supabase/client";
import type { AppSupabaseClient } from "@/lib/supabase/types";
import { RPC } from "@/lib/database/rpc";
import { fetchChildEngagement } from "@/lib/child/fetch-child-engagement";
import {
  DEFAULT_CHILD_ENGAGEMENT_SETTINGS,
  type ChildEngagementData,
} from "@/lib/child/engagement-types";
import { getJakartaTodayString } from "@/lib/child/jakarta-today";
import type { ChildProfile, Goal, Task, TaskRequest } from "@/types/database";

/** RPC kustom belum terdaftar di generated Database types. */
function callProfileRpc(supabase: AppSupabaseClient, fn: string, profileId: string) {
  const client = supabase as unknown as {
    rpc: (
      name: string,
      args: { p_profile_id: string },
    ) => Promise<{ data: unknown; error: unknown }>;
  };
  return client.rpc(fn, { p_profile_id: profileId });
}

async function fetchWalletBalance(
  supabase: AppSupabaseClient,
  profileId: string,
): Promise<number> {
  const { data, error } = await (supabase as unknown as {
    rpc: (
      name: string,
      args: { p_profile_id: string },
    ) => Promise<{ data: unknown; error: unknown }>;
  }).rpc(RPC.computeWalletBalance, { p_profile_id: profileId });

  if (error || typeof data !== "number") return 0;
  return data;
}

const MISSION_WINDOW_DAYS = 7;

/** Geser tanggal YYYY-MM-DD sebanyak `days` hari kalender. */
function shiftDateString(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export type ChildHomeData = {
  child: ChildProfile | null;
  /** Target aktif tertua; sama dengan yang tampil di kartu anak beranda ortu. */
  activeGoal: Goal | null;
  /** Jumlah target aktif lain selain `activeGoal`. */
  otherActiveGoalCount: number;
  totalPoints: number;
  /** Misi disetujui dengan tanggal misi dalam 7 hari terakhir (termasuk hari ini). */
  missionsDoneLast7Days: number;
  engagement: ChildEngagementData;
};

export type TaskWithStatus = Task & {
  submissionsToday: number;
  isCompletedToday: boolean;
  isPendingToday: boolean;
  isFeatured?: boolean;
};

export type ChildTargetsData = {
  goals: Goal[];
  totalPoints: number;
  goalSaveEnabled: boolean;
};

export type ChildMissionsBundle = {
  tasks: TaskWithStatus[];
  pendingRequests: TaskRequest[];
};

export async function fetchChildPoints(profileId: string): Promise<number> {
  const supabase = createClient();
  return fetchWalletBalance(supabase, profileId);
}

type FamilySettingsHomeRow = {
  micro_anim_enabled?: boolean;
  daily_tip_enabled?: boolean;
  family_garden_enabled?: boolean;
};

async function fetchFamilyHomeSettings(
  client: AppSupabaseClient,
  familyId: string,
): Promise<FamilySettingsHomeRow | null> {
  const { data, error } = await client
    .from("family_settings")
    .select(
      "micro_anim_enabled, daily_tip_enabled, family_garden_enabled",
    )
    .eq("family_id", familyId)
    .maybeSingle();

  if (error) {
    console.error("fetchFamilyHomeSettings:", error);
    return null;
  }

  return data as FamilySettingsHomeRow | null;
}

export async function fetchChildHomeData(
  profileId: string,
  supabase?: AppSupabaseClient,
): Promise<ChildHomeData> {
  const client = supabase ?? createClient();
  const todayStr = getJakartaTodayString();

  const weekStartStr = shiftDateString(todayStr, -(MISSION_WINDOW_DAYS - 1));

  const [profileResult, totalPoints, goalResult, missionsResult] = await Promise.all([
    client.from("child_profiles").select("*").eq("id", profileId).maybeSingle(),
    fetchWalletBalance(client, profileId),
    // Anak boleh punya beberapa target aktif; maybeSingle() akan gagal bila ada dua.
    client
      .from("goals")
      .select("*")
      .eq("profile_id", profileId)
      .eq("status", "active")
      .order("created_at", { ascending: true }),
    // Dihitung per tanggal misi (period_date), bukan tanggal disetujui ortu.
    client
      .from("task_history")
      .select("id", { count: "exact", head: true })
      .eq("profile_id", profileId)
      .eq("status", "approved")
      .gte("period_date", weekStartStr)
      .lte("period_date", todayStr),
  ]);

  if (goalResult.error) throw goalResult.error;
  const activeGoals = goalResult.data ?? [];
  const missionsDoneLast7Days = missionsResult.error ? 0 : (missionsResult.count ?? 0);

  const child = profileResult.data ?? null;
  const emptyEngagement: ChildEngagementData = {
    personalStickyMessage: null,
    familyBroadcastMessage: null,
    stickyMessage: null,
    dailyTip: null,
    settings: { ...DEFAULT_CHILD_ENGAGEMENT_SETTINGS },
  };

  const childStickySource = child as { parent_sticky_message?: string | null } | null;
  const childStickyMessage =
    typeof childStickySource?.parent_sticky_message === "string" &&
    childStickySource.parent_sticky_message.trim()
      ? childStickySource.parent_sticky_message.trim()
      : null;

  // Konsep v2 · K11: target bersama keluarga dibekukan, jadi tidak diambil di beranda anak.
  const [engagementBase, sticky] = await (async () => {
    const stickyOptions = { parentStickyMessage: childStickyMessage };

    if (!child?.family_id) {
      return [
        emptyEngagement,
        await loadStickyMessages(client, profileId, null, stickyOptions),
      ] as const;
    }

    const familyId = child.family_id;
    const settingsRow = await fetchFamilyHomeSettings(client, familyId);

    return Promise.all([
      fetchChildEngagement(profileId, familyId, client, { settingsRow }),
      loadStickyMessages(client, profileId, familyId, stickyOptions),
    ] as const);
  })();

  const engagement = {
    ...engagementBase,
    personalStickyMessage: sticky.personalStickyMessage,
    familyBroadcastMessage: sticky.familyBroadcastMessage,
    stickyMessage: sticky.stickyMessage,
  };

  return {
    child,
    activeGoal: activeGoals[0] ?? null,
    otherActiveGoalCount: Math.max(0, activeGoals.length - 1),
    totalPoints,
    missionsDoneLast7Days,
    engagement,
  };
}

export async function fetchChildMissionsData(
  profileId: string,
  supabase?: AppSupabaseClient,
): Promise<ChildMissionsBundle> {
  const client = supabase ?? createClient();
  const todayStr = getJakartaTodayString();

  const [tasksResult, historyResult, featuredResult, pendingRequestsResult] =
    await Promise.all([
    client
      .from("tasks")
      .select("*")
      .eq("profile_id", profileId)
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
    client
      .from("task_history")
      .select("id, task_id, status")
      .eq("profile_id", profileId)
      .eq("period_date", todayStr),
    callProfileRpc(client, "compute_featured_task", profileId),
    client
      .from("task_requests")
      .select("*")
      .eq("profile_id", profileId)
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
  ]);

  if (tasksResult.error) throw tasksResult.error;
  if (historyResult.error) throw historyResult.error;

  const todayHistory = historyResult.data ?? [];
  const featuredData = featuredResult.data as
    | { task_id: string; multiplier_text: string; multiplier_value: number }[]
    | null;
  const featuredTask =
    featuredData && featuredData.length > 0 ? featuredData[0] : null;

  const tasks = (tasksResult.data ?? []).map((task) => {
    const submissions = todayHistory.filter((h) => h.task_id === task.id);
    const isCompleted = submissions.some((h) => h.status === "approved");
    const isPending = submissions.some((h) => h.status === "pending");
    const isFeatured = featuredTask && featuredTask.task_id === task.id;

    return {
      ...task,
      submissionsToday: submissions.length,
      isCompletedToday: isCompleted,
      isPendingToday: isPending,
      isFeatured: !!isFeatured,
    };
  });

  return {
    tasks,
    pendingRequests: (pendingRequestsResult.data as TaskRequest[]) ?? [],
  };
}

export async function fetchChildTargetsData(
  profileId: string,
  supabase?: AppSupabaseClient,
): Promise<ChildTargetsData> {
  const client = supabase ?? createClient();

  const { data: child } = await client
    .from("child_profiles")
    .select("family_id")
    .eq("id", profileId)
    .maybeSingle();

  const [goalsResult, totalPoints, settingsResult] = await Promise.all([
    client
      .from("goals")
      .select("*")
      .eq("profile_id", profileId)
      .order("created_at", { ascending: false }),
    fetchWalletBalance(client, profileId),
    child?.family_id
      ? client
          .from("family_settings")
          .select("goal_save_enabled")
          .eq("family_id", child.family_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return {
    goals: goalsResult.data ?? [],
    totalPoints,
    goalSaveEnabled: settingsResult.data?.goal_save_enabled ?? true,
  };
}
