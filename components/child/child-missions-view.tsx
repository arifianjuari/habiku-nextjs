"use client";

import { useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ChevronRight, Clock, Lightbulb } from "lucide-react";
import { useChildModeStore } from "@/lib/stores/child-mode-store";
import { prefetchChildTask } from "@/lib/child/prefetch-child-queries";
import { useChildMissionsData } from "@/lib/hooks/use-child-missions-data";
import { PageLoadingSkeleton } from "@/components/shared/page-loading-skeleton";
import { ChildFetchingIndicator } from "@/components/shared/child-fetching-indicator";
import { ChildMissionRequestDialog } from "@/components/child/child-mission-request-dialog";
import { m } from "@/lib/motion";
import { ChildMotionRoot } from "@/components/child/child-motion-root";
import {
  KidCard,
  KidChip,
  KidEmptyState,
  KidPageHeader,
  KidProgressBar,
  KidSectionTitle,
  kidButtonClass,
} from "@/components/child/ui/kid-ui";
import {
  formatMaxSubmissionsLabel,
  getFrequencyDisplayLabel,
  normalizeFrequencyForParentForm,
} from "@/lib/tasks/mission-frequency";
import { isUnpaidReward } from "@/lib/energy";
import { formatEnergy } from "@/lib/energy/format-energy";
import type { TaskWithStatus } from "@/lib/child/fetch-child-data";
import { cn } from "@/lib/utils";

const CATEGORY_CONFIG: Record<string, { label: string; emoji: string; well: string; text: string }> = {
  ibadah: { label: "Ibadah", emoji: "🤲", well: "bg-violet-100", text: "text-violet-800" },
  belajar: { label: "Belajar", emoji: "📚", well: "bg-amber-100", text: "text-amber-800" },
  kebersihan: { label: "Kebersihan", emoji: "🧹", well: "bg-cyan-100", text: "text-cyan-800" },
  olahraga: { label: "Olahraga", emoji: "⚽", well: "bg-emerald-100", text: "text-emerald-800" },
  lainnya: { label: "Lainnya", emoji: "✨", well: "bg-stone-100", text: "text-stone-700" },
};

function RewardBadge({ points, muted = false }: { points: number; muted?: boolean }) {
  if (isUnpaidReward(points)) {
    return <KidChip tone="stone">Tanpa energi</KidChip>;
  }
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-0.5 rounded-full px-2.5 py-1 font-kid text-base font-semibold tabular-nums",
        muted ? "bg-stone-100 text-stone-500" : "bg-amber-100 text-amber-900",
      )}
    >
      +{formatEnergy(points)}
      <span aria-hidden>⚡</span>
      <span className="sr-only">energi</span>
    </span>
  );
}

type MissionGroup = "todo" | "waiting" | "done";

function groupOf(task: TaskWithStatus): MissionGroup {
  const isLimitReached = task.submissionsToday >= task.max_submissions_per_period;
  if (!isLimitReached) return "todo";
  return task.isPendingToday ? "waiting" : "done";
}

export function ChildMissionsView() {
  const queryClient = useQueryClient();
  const { profileId } = useChildModeStore();
  const { data, isLoading, isFetching } = useChildMissionsData(profileId);
  const [requestOpen, setRequestOpen] = useState(false);

  const warmTask = (taskId: string) => {
    void prefetchChildTask(queryClient, taskId);
  };

  const tasks = data?.tasks ?? [];
  const pendingRequests = data?.pendingRequests ?? [];

  if (!profileId || (isLoading && tasks.length === 0 && pendingRequests.length === 0)) {
    return <PageLoadingSkeleton variant="child" className="min-h-[50vh]" />;
  }

  const todo = tasks
    .filter((t) => groupOf(t) === "todo")
    .toSorted((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  const waiting = tasks.filter((t) => groupOf(t) === "waiting");
  const done = tasks.filter((t) => groupOf(t) === "done");
  const doneToday = tasks.filter((t) => t.isCompletedToday).length;
  const progress = tasks.length > 0 ? (doneToday / tasks.length) * 100 : 0;

  const renderMeta = (task: TaskWithStatus) => {
    const config = CATEGORY_CONFIG[task.category] ?? CATEGORY_CONFIG.lainnya;
    // Di kartu cukup frekuensi; batas kirim muncul hanya bila lebih dari sekali.
    const frequency = task.frequency_type
      ? `${getFrequencyDisplayLabel(task.frequency_type)}${task.max_submissions_per_period > 1 ? ` · ${task.max_submissions_per_period}x` : ""}`
      : null;
    return (
      <p className="mt-0.5 truncate text-sm text-stone-600">
        <span className={cn("font-semibold", config.text)}>{config.label}</span>
        {frequency ? ` · ${frequency}` : null}
      </p>
    );
  };

  return (
    <ChildMotionRoot>
      <div className="relative space-y-5" data-fetching={isFetching ? "" : undefined}>
        <ChildFetchingIndicator isFetching={isFetching && tasks.length > 0} />

        <KidPageHeader
          emoji="🚀"
          tone="green"
          title="Misi"
          subtitle="Kerjakan, kirim, lalu dapat energi!"
          aside={
            <button
              type="button"
              onClick={() => setRequestOpen(true)}
              className={cn(kidButtonClass("amber"), "min-h-11 px-3 text-sm")}
            >
              <Lightbulb className="size-4" aria-hidden />
              Ajukan
            </button>
          }
        />

        {tasks.length > 0 ? (
          <KidCard className="py-3.5">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <p className="font-kid text-base font-semibold text-stone-900">Hari ini</p>
              <p className="font-kid text-base font-semibold tabular-nums text-emerald-700">
                {doneToday} dari {tasks.length} selesai
              </p>
            </div>
            <KidProgressBar value={progress} tone="green" label="Misi hari ini yang selesai" />
            {todo.length === 0 ? (
              <p className="mt-2 text-sm font-medium text-stone-700">
                {waiting.length > 0
                  ? "Semua sudah kamu kirim. Tunggu Papa/Mama mengecek ya!"
                  : "Hebat, semua misi hari ini beres! 🎉"}
              </p>
            ) : null}
          </KidCard>
        ) : null}

        <ChildMissionRequestDialog open={requestOpen} onOpenChange={setRequestOpen} profileId={profileId} />

        {tasks.length === 0 ? (
          <KidEmptyState
            emoji="📝"
            title="Belum ada misi"
            action={
              <button
                type="button"
                onClick={() => setRequestOpen(true)}
                className={kidButtonClass("amber")}
              >
                <Lightbulb className="size-5" aria-hidden />
                Ajukan misi
              </button>
            }
          >
            Minta Papa atau Mama menambahkan misi, atau usulkan misimu sendiri.
          </KidEmptyState>
        ) : null}

        {todo.length > 0 ? (
          <section aria-labelledby="missions-todo">
            <KidSectionTitle id="missions-todo" emoji="🎯">
              Ayo kerjakan ({todo.length})
            </KidSectionTitle>
            <ul className="space-y-3">
              {todo.map((task, index) => {
                const config = CATEGORY_CONFIG[task.category] ?? CATEGORY_CONFIG.lainnya;
                return (
                  <m.li
                    key={task.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index, 6) * 0.04 }}
                  >
                    <Link
                      href={`/child/missions/${task.id}`}
                      onMouseEnter={() => warmTask(task.id)}
                      onFocus={() => warmTask(task.id)}
                      onTouchStart={() => warmTask(task.id)}
                      className={cn(
                        "kid-press flex min-h-20 items-center gap-3 rounded-[1.5rem] border-2 bg-white p-3 pr-2",
                        task.isFeatured
                          ? "border-amber-300 bg-gradient-to-br from-amber-50 to-white shadow-[0_4px_0_#fcd34d]"
                          : "border-[#F0E4D3] shadow-[0_4px_0_#F0E4D3]",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "flex size-14 shrink-0 items-center justify-center rounded-2xl text-3xl leading-none",
                          config.well,
                        )}
                      >
                        {config.emoji}
                      </span>
                      <span className="min-w-0 flex-1">
                        {task.isFeatured ? (
                          <span className="mb-0.5 block text-xs font-bold text-amber-700">⭐ Misi sorotan</span>
                        ) : null}
                        <span className="block font-kid text-lg font-semibold leading-snug text-stone-900">
                          {task.title}
                        </span>
                        {renderMeta(task)}
                        {task.isCompletedToday || task.isPendingToday ? (
                          <span className="mt-1 block text-xs font-semibold text-emerald-700">
                            {task.isCompletedToday ? "✓ Sudah selesai, boleh lagi" : "⏳ Satu sedang dicek"}
                          </span>
                        ) : null}
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1.5">
                        <RewardBadge points={task.reward_points} />
                        <ChevronRight className="size-5 text-stone-400" aria-hidden />
                      </span>
                    </Link>
                  </m.li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {waiting.length > 0 || pendingRequests.length > 0 ? (
          <section aria-labelledby="missions-waiting">
            <KidSectionTitle id="missions-waiting" emoji="⏳">
              Sedang dicek Papa/Mama
            </KidSectionTitle>
            <ul className="space-y-2.5">
              {waiting.map((task) => {
                const config = CATEGORY_CONFIG[task.category] ?? CATEGORY_CONFIG.lainnya;
                return (
                  <li
                    key={task.id}
                    className="flex items-center gap-3 rounded-[1.5rem] border-2 border-amber-200 bg-amber-50 p-3"
                  >
                    <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white text-2xl">
                      {config.emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-kid text-base font-semibold text-stone-900">{task.title}</span>
                      <span className="mt-0.5 inline-flex items-center gap-1 text-sm text-amber-800">
                        <Clock className="size-3.5" aria-hidden />
                        Sudah dikirim
                      </span>
                    </span>
                    <RewardBadge points={task.reward_points} muted />
                  </li>
                );
              })}
              {pendingRequests.map((request) => {
                const freqType = request.requested_frequency_type ?? "daily";
                const meta = `${getFrequencyDisplayLabel(freqType)} · ${formatMaxSubmissionsLabel(
                  request.requested_max_submissions_per_period ?? 1,
                  normalizeFrequencyForParentForm(freqType),
                )}${request.note ? ` · ${request.note}` : ""}`;
                return (
                  <li
                    key={request.id}
                    className="flex items-center gap-3 rounded-[1.5rem] border-2 border-dashed border-amber-300 bg-white p-3"
                  >
                    <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-2xl">
                      💡
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold text-amber-700">Usulan misi baru</span>
                      <span className="block font-kid text-base font-semibold text-stone-900">{request.title}</span>
                      <span className="mt-0.5 block truncate text-sm text-stone-600">{meta}</span>
                    </span>
                    <RewardBadge points={request.requested_reward_points} muted />
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {done.length > 0 ? (
          <section aria-labelledby="missions-done">
            <KidSectionTitle id="missions-done" emoji="🏅">
              Selesai hari ini
            </KidSectionTitle>
            <ul className="space-y-2.5">
              {done.map((task) => {
                const config = CATEGORY_CONFIG[task.category] ?? CATEGORY_CONFIG.lainnya;
                return (
                  <li
                    key={task.id}
                    className="flex items-center gap-3 rounded-[1.5rem] border-2 border-emerald-200 bg-emerald-50 p-3"
                  >
                    <span aria-hidden className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white text-2xl">
                      {config.emoji}
                      <CheckCircle2 className="absolute -bottom-1 -right-1 size-5 rounded-full bg-white text-emerald-600" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-kid text-base font-semibold text-stone-900">{task.title}</span>
                      <span className="mt-0.5 block text-sm text-emerald-800">
                        {task.isCompletedToday ? "Disetujui 🎉" : "Sudah habis untuk hari ini"}
                      </span>
                    </span>
                    <RewardBadge points={task.reward_points} muted={!task.isCompletedToday} />
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </div>
    </ChildMotionRoot>
  );
}
