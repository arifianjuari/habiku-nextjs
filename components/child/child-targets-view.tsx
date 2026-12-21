"use client";

import { ChevronRight } from "lucide-react";
import { useChildModeStore } from "@/lib/stores/child-mode-store";
import { useChildTargetsData } from "@/lib/hooks/use-child-targets-data";
import { PageLoadingSkeleton } from "@/components/shared/page-loading-skeleton";
import { ChildFetchingIndicator } from "@/components/shared/child-fetching-indicator";
import { m } from "@/lib/motion";
import { ChildMotionRoot } from "@/components/child/child-motion-root";
import { ChildGoalClaimPanel } from "@/components/child/child-goal-claim-panel";
import { ChildGoalMoveEnergy } from "@/components/child/child-goal-move-energy";
import {
  KidCard,
  KidChip,
  KidEmptyState,
  KidLinkButton,
  KidPageHeader,
  KidProgressBar,
  KidRing,
  KidSectionTitle,
} from "@/components/child/ui/kid-ui";
import { formatEnergy } from "@/lib/energy/format-energy";

/** Kalimat penyemangat sesuai seberapa dekat target. */
function cheerFor(percent: number): string {
  if (percent >= 75) return "Sedikit lagi! 🔥";
  if (percent >= 50) return "Sudah lewat separuh! 💪";
  if (percent >= 25) return "Terus isi ya! 🌱";
  if (percent > 0) return "Awal yang bagus! ✨";
  return "Ayo mulai isi! 🚀";
}

export function ChildTargetsView() {
  const { profileId } = useChildModeStore();
  const { data, isLoading, isFetching } = useChildTargetsData(profileId);

  if (!profileId || (isLoading && !data)) {
    return <PageLoadingSkeleton variant="child" className="min-h-[50vh]" />;
  }

  if (!data) {
    return (
      <KidEmptyState emoji="🙈" title="Target gagal dimuat" className="mt-6">
        Muat ulang halaman, lalu coba lagi.
      </KidEmptyState>
    );
  }

  const { goals, totalPoints, goalSaveEnabled } = data;
  const activeGoals = goals.filter((g) => g.status === "active");
  const readyToClaimGoals = goals.filter((g) => g.status === "ready_to_claim");
  const completedCount = goals.filter((g) => g.status === "completed").length;
  const archivedGoals = goals.filter((g) => g.status === "archived");

  return (
    <ChildMotionRoot>
      <div className="relative space-y-5" data-fetching={isFetching ? "" : undefined}>
        <ChildFetchingIndicator isFetching={isFetching && !!data} />

        <KidPageHeader
          emoji="🎯"
          tone="rose"
          title="Target"
          subtitle="Isi hadiah impianmu dengan energi."
          aside={
            <div className="flex shrink-0 flex-col items-end rounded-2xl border-2 border-amber-200 bg-amber-50 px-3 py-1.5">
              <span className="text-xs font-semibold text-amber-800">Dompet</span>
              <span className="font-kid text-lg font-semibold tabular-nums leading-tight text-stone-900">
                ⚡ {formatEnergy(totalPoints)}
              </span>
            </div>
          }
        />

        {readyToClaimGoals.length > 0 ? (
          <section aria-labelledby="targets-ready" className="space-y-3">
            <KidSectionTitle id="targets-ready" emoji="🎉" className="mb-0">
              Hadiah siap diklaim!
            </KidSectionTitle>
            {readyToClaimGoals.map((goal) => (
              <m.div
                key={goal.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-[1.75rem] border-2 border-emerald-300 bg-gradient-to-br from-emerald-100 via-emerald-50 to-white p-4 shadow-[0_4px_0_#6ee7b7]"
              >
                <div className="flex items-center gap-3">
                  <span aria-hidden className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-white text-4xl shadow-[0_3px_0_#a7f3d0]">
                    🎁
                  </span>
                  <div className="min-w-0">
                    <p className="font-kid text-xl font-bold leading-snug text-stone-900">{goal.title}</p>
                    <p className="text-sm text-emerald-800">
                      ⚡ {formatEnergy(goal.current_hp)} terkumpul. Kamu berhasil!
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <ChildGoalClaimPanel goal={goal} goalSaveEnabled={goalSaveEnabled} />
                </div>
              </m.div>
            ))}
          </section>
        ) : null}

        <section aria-labelledby="targets-active" className="space-y-3">
          <KidSectionTitle id="targets-active" emoji="🚩" className="mb-0">
            Sedang dikejar
          </KidSectionTitle>

          {activeGoals.length === 0 ? (
            <KidEmptyState emoji="🌟" title="Belum ada target aktif">
              Ngobrol dengan Papa atau Mama untuk memilih hadiah impian, lalu isi dengan energi dari dompetmu.
            </KidEmptyState>
          ) : (
            activeGoals.map((goal, index) => {
              const progress =
                goal.target_hp > 0 ? Math.min(100, (goal.current_hp / goal.target_hp) * 100) : 0;
              const isReady = goal.current_hp >= goal.target_hp;
              const remaining = Math.max(0, goal.target_hp - goal.current_hp);

              return (
                <m.div
                  key={goal.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index, 5) * 0.05 }}
                >
                  <KidCard>
                    <div className="flex items-center gap-4">
                      <KidRing value={progress} tone={isReady ? "green" : "rose"} label={`Progres ${goal.title}`}>
                        <span aria-hidden className="text-3xl leading-none">
                          {isReady ? "🎁" : "🎀"}
                        </span>
                      </KidRing>
                      <div className="min-w-0 flex-1">
                        <p className="font-kid text-xl font-semibold leading-snug text-stone-900">{goal.title}</p>
                        <p className="mt-0.5 text-sm font-medium text-rose-700">
                          {isReady ? "Penuh! Siap diklaim 🎉" : cheerFor(progress)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-kid text-base font-semibold tabular-nums text-stone-900">
                          ⚡ {formatEnergy(goal.current_hp)}
                          <span className="text-stone-500"> / {formatEnergy(goal.target_hp)}</span>
                        </span>
                        <span className="font-kid text-base font-semibold tabular-nums text-rose-700">
                          {Math.floor(progress)}%
                        </span>
                      </div>
                      <KidProgressBar value={progress} tone={isReady ? "green" : "rose"} label={`Progres target ${goal.title}`} />
                      {!isReady ? (
                        <p className="mt-2 text-sm text-stone-600">
                          Kurang <strong className="text-stone-900">{formatEnergy(remaining)} ⚡</strong> lagi
                          {totalPoints >= remaining && remaining > 0 ? " — isi dompetmu cukup!" : "."}
                        </p>
                      ) : null}
                    </div>

                    <div className="mt-4">
                      <ChildGoalMoveEnergy goal={goal} walletBalance={totalPoints} />
                    </div>
                  </KidCard>
                </m.div>
              );
            })
          )}
        </section>

        {archivedGoals.length > 0 ? (
          <section aria-labelledby="targets-dreams" className="space-y-3">
            <KidSectionTitle id="targets-dreams" emoji="💭" className="mb-0">
              Impian berikutnya
            </KidSectionTitle>
            {archivedGoals.map((goal) => (
              <div
                key={goal.id}
                className="rounded-[1.5rem] border-2 border-dashed border-[#E9DAC4] bg-white/80 p-3"
              >
                <div className="flex items-center gap-3">
                  <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-stone-100 text-2xl">
                    💭
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-kid text-base font-semibold text-stone-900">{goal.title}</p>
                    <p className="text-sm text-stone-600">
                      {goal.current_hp > 0
                        ? `Masih ada ⚡ ${formatEnergy(goal.current_hp)} di sini`
                        : `Butuh ⚡ ${formatEnergy(goal.target_hp)}`}
                    </p>
                  </div>
                  <KidChip tone="stone">Antre</KidChip>
                </div>
                {goal.current_hp > 0 ? (
                  <div className="mt-3">
                    <ChildGoalMoveEnergy goal={goal} walletBalance={totalPoints} allowFill={false} />
                  </div>
                ) : null}
              </div>
            ))}
          </section>
        ) : null}

        {/* Hadiah yang sudah tercapai tinggal di Kebun, tidak diulang di sini. */}
        <KidLinkButton href="/child/garden" tone="plain" block>
          <span aria-hidden>🏆</span>
          {completedCount > 0 ? `Hadiah tercapai (${completedCount})` : "Kebun hadiahku"}
          <ChevronRight className="size-5" aria-hidden />
        </KidLinkButton>
      </div>
    </ChildMotionRoot>
  );
}
