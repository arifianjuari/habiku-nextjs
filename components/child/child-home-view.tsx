"use client";

import { useEffect, useState, useTransition, type CSSProperties } from "react";
import { useChildModeStore } from "@/lib/stores/child-mode-store";
import { toast } from "sonner";
import { Calendar, CheckCircle, Gift, ListTodo } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { checkInChildAction } from "@/app/child/actions";
import { ChildBroadcastSticky } from "@/components/child/child-broadcast-sticky";
import { ChildDailyTipStrip } from "@/components/child/child-daily-tip-strip";
import { ChildAvatar } from "@/components/shared/child-avatar";
import { PageLoadingSkeleton } from "@/components/shared/page-loading-skeleton";
import { ChildFetchingIndicator } from "@/components/shared/child-fetching-indicator";
import {
  useChildHomeData,
  usePatchChildHomeCache,
} from "@/lib/hooks/use-child-home-data";
import {
  buildChildAccentSoft,
  buildChildHeroGradient,
  resolveHomeCardAccent,
} from "@/lib/child/resolve-home-card-accent";
import type { ChildHomeData } from "@/lib/child/fetch-child-data";
import { cn } from "@/lib/utils";

type ChildHomeViewProps = {
  initialData?: ChildHomeData;
};

function enterStyle(delayMs: number, enabled: boolean): CSSProperties | undefined {
  return enabled ? { animationDelay: `${delayMs}ms` } : undefined;
}

export function ChildHomeView({ initialData }: ChildHomeViewProps = {}) {
  const { profileId, profileName } = useChildModeStore();
  const { data, isLoading, isFetching } = useChildHomeData(profileId, initialData);
  const patchHome = usePatchChildHomeCache(profileId ?? "");
  const [isPending, startTransition] = useTransition();
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const handleCheckIn = () => {
    if (!profileId) return;

    startTransition(async () => {
      const res = await checkInChildAction(profileId);
      if (res?.error) {
        toast.error(res.error);
        return;
      }

      if (res.already) {
        toast.info("Kamu sudah melakukan check-in hari ini.");
      } else {
        toast.success(`Check-in berhasil. Kamu mendapat +${res.bonus} energi.`);
      }

      patchHome({
        isCheckedInToday: true,
        checkInChain:
          typeof res.chain_length === "number"
            ? res.chain_length
            : (data?.checkInChain ?? 0),
        totalPoints:
          (data?.totalPoints ?? 0) + (res.already ? 0 : (res.bonus || 2)),
      });
    });
  };

  if (!hasMounted || !profileId || (isLoading && !data)) {
    return <PageLoadingSkeleton variant="child" className="min-h-[50vh]" />;
  }

  if (!data) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
        <p className="text-sm font-semibold text-foreground">Beranda gagal dimuat.</p>
        <p className="text-xs text-muted-foreground">Muat ulang halaman, lalu coba lagi.</p>
      </div>
    );
  }

  const {
    child,
    activeGoal,
    otherActiveGoalCount,
    totalPoints,
    checkInChain,
    isCheckedInToday,
    engagement,
  } = data;
  const {
    personalStickyMessage,
    familyBroadcastMessage,
    dailyTip,
    settings,
  } = engagement;
  const heroSubtitle =
    familyBroadcastMessage ??
    "Kumpulkan energi dari misi, lalu klaim hadiah yang kamu kejar.";
  const childAccent = resolveHomeCardAccent(child?.home_card_accent, {
    gender: child?.gender,
    fallback: "#10B981",
  });
  const firstName = (profileName || "Petualang").split(" ")[0];
  const playMotion = settings.microAnimEnabled;

  const goalPercent = activeGoal
    ? Math.min(100, (activeGoal.current_hp / activeGoal.target_hp) * 100)
    : 0;
  const remainingEnergy = activeGoal
    ? Math.max(0, activeGoal.target_hp - activeGoal.current_hp)
    : 0;
  const goalReady = Boolean(activeGoal && activeGoal.current_hp >= activeGoal.target_hp);

  return (
    <div className="relative space-y-4 pb-2" data-fetching={isFetching ? "" : undefined}>
      <ChildFetchingIndicator isFetching={isFetching && !!data} />

      {/* Kartu sapaan: titik fokus beranda. Wash aksen anak menandai identitas, bayangan hanya di kartu ini. */}
      <section
        className={cn(
          "overflow-hidden rounded-3xl border border-white/70 p-4 shadow-[0_10px_22px_-8px_rgba(15,23,20,0.16)]",
          playMotion && "motion-safe:animate-child-home-enter",
        )}
        style={{
          backgroundImage: buildChildHeroGradient(childAccent),
          ...enterStyle(0, playMotion),
        }}
        aria-labelledby="child-home-greeting"
      >
        <div className="flex items-start gap-3">
          <ChildAvatar
            name={profileName || "Anak"}
            avatarUrl={child?.avatar_url || null}
            avatarPreference={child?.avatar_preference}
            avatarEmoji={child?.avatar_emoji}
            accentColor={childAccent}
            plain
            className={cn(
              "h-16 w-16 shrink-0 rounded-2xl bg-white text-xl font-bold",
              playMotion && "motion-safe:animate-child-home-pop",
            )}
            fallbackSizeClass="text-2xl"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <h1
              id="child-home-greeting"
              className="font-heading text-2xl font-bold leading-tight tracking-tight text-foreground"
            >
              Hai, {firstName}
            </h1>
            <p className="text-sm leading-relaxed text-foreground/80">{heroSubtitle}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div
            className="rounded-2xl bg-white/80 px-3 py-3"
            style={{ backgroundColor: "color-mix(in srgb, white 78%, #f59e0b)" }}
          >
            <p className="text-xs font-medium text-amber-900">Dompet ⚡</p>
            <p className="mt-1 font-heading text-2xl font-bold tabular-nums leading-none text-amber-800">
              {totalPoints}
            </p>
          </div>
          <div
            className="rounded-2xl px-3 py-3"
            style={{ backgroundColor: buildChildAccentSoft(childAccent, 28) }}
          >
            <p className="text-xs font-medium text-foreground/80">Check-in</p>
            <p className="mt-1 font-heading text-2xl font-bold tabular-nums leading-none text-foreground">
              {checkInChain}{" "}
              <span className="text-sm font-semibold text-foreground/70">hari</span>
            </p>
          </div>
        </div>
      </section>

      {personalStickyMessage && profileId ? (
        <div className={cn(playMotion && "motion-safe:animate-child-home-enter")} style={enterStyle(60, playMotion)}>
          <ChildBroadcastSticky
            profileId={profileId}
            message={personalStickyMessage}
            microAnimEnabled={settings.microAnimEnabled}
          />
        </div>
      ) : null}

      <section
        className={cn(
          "rounded-3xl border border-amber-200/80 bg-[color-mix(in_srgb,#f59e0b_12%,white)] p-4",
          playMotion && "motion-safe:animate-child-home-enter",
        )}
        style={enterStyle(90, playMotion)}
        aria-labelledby="child-home-checkin"
      >
        <div className="mb-3 flex items-start gap-2.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-amber-400 text-amber-950">
            <Calendar className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 id="child-home-checkin" className="text-sm font-semibold text-foreground">
              Absen harian
            </h2>
            <p className="text-xs text-amber-950/80">
              {isCheckedInToday
                ? "Sudah tercatat hari ini."
                : "Klaim 2 energi untuk check-in hari ini."}
            </p>
          </div>
        </div>

        {!isCheckedInToday ? (
          <Button
            onClick={handleCheckIn}
            disabled={isPending}
            className="h-11 w-full cursor-pointer rounded-2xl bg-amber-500 text-sm font-semibold text-amber-950 hover:bg-amber-400 active:scale-[0.98] motion-reduce:active:scale-100"
          >
            {isPending ? "Menyimpan check-in..." : "Klaim check-in, +2 energi"}
          </Button>
        ) : (
          <p
            className={cn(
              "flex min-h-11 items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 text-sm font-medium text-emerald-950",
              playMotion && "motion-safe:animate-child-home-pop",
            )}
          >
            <CheckCircle className="size-5 shrink-0 text-primary" aria-hidden />
            Check-in hari ini sudah selesai.
          </p>
        )}
      </section>

      {activeGoal ? (
        <section
          className={cn(
            "rounded-3xl border border-white/80 bg-white p-4",
            playMotion && "motion-safe:animate-child-home-enter",
          )}
          style={enterStyle(140, playMotion)}
          aria-labelledby="child-home-goal"
        >
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-2.5">
              <span
                className="flex size-11 shrink-0 items-center justify-center rounded-2xl text-foreground"
                style={{ backgroundColor: buildChildAccentSoft(childAccent, 30) }}
              >
                <Gift className="size-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <h2 id="child-home-goal" className="text-sm font-semibold text-foreground">
                  Target hadiah
                </h2>
                <p className="truncate text-sm font-medium text-foreground">{activeGoal.title}</p>
              </div>
            </div>
            <p className="shrink-0 text-sm font-semibold tabular-nums text-primary">
              {Math.round(goalPercent)}%
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="text-muted-foreground">Energi terkumpul</span>
              <span className="font-semibold tabular-nums text-foreground">
                {activeGoal.current_hp}/{activeGoal.target_hp}
              </span>
            </div>
            <div
              className="h-3 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(goalPercent)}
              aria-label={`Progres target ${activeGoal.title}`}
            >
              <div
                className="h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none"
                style={{ width: `${goalPercent}%`, backgroundColor: childAccent }}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              {goalReady
                ? "Energi sudah cukup. Buka Target untuk klaim hadiah ke Papa atau Mama."
                : totalPoints >= remainingEnergy
                  ? `Masih kurang ${remainingEnergy} energi. Dompetmu cukup, pindahkan energinya di halaman Target.`
                  : totalPoints > 0
                    ? `Masih kurang ${remainingEnergy} energi. Pindahkan energi dari dompet di halaman Target, lalu kerjakan misi untuk menambah isi dompet.`
                    : `Masih kurang ${remainingEnergy} energi. Kerjakan misi untuk mengisi dompet, lalu pindahkan ke target ini.`}
            </p>
          </div>

          <Link
            href="/child/targets"
            className="mt-3 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-2xl border border-border bg-card px-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted active:bg-muted"
          >
            {otherActiveGoalCount > 0
              ? `Lihat semua target (${otherActiveGoalCount + 1})`
              : "Lihat target"}
          </Link>
        </section>
      ) : (
        <section
          className={cn(
            "rounded-3xl border border-dashed border-primary/30 bg-white p-5 text-center",
            playMotion && "motion-safe:animate-child-home-enter",
          )}
          style={enterStyle(140, playMotion)}
        >
          <h2 className="text-sm font-semibold text-foreground">Belum ada target hadiah</h2>
          <p className="mx-auto mt-2 max-w-[16rem] text-sm leading-relaxed text-muted-foreground">
            Minta Papa atau Mama membuatkan target pertamamu. Setelah itu, pindahkan energi dari dompet untuk mengisinya.
          </p>
          <Link
            href="/child/missions"
            className="mt-4 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 active:bg-primary/80"
          >
            Buka misi
          </Link>
        </section>
      )}

      {settings.dailyTipEnabled && dailyTip ? (
        <div className={cn(playMotion && "motion-safe:animate-child-home-enter")} style={enterStyle(180, playMotion)}>
          <ChildDailyTipStrip tip={dailyTip} microAnimEnabled={settings.microAnimEnabled} />
        </div>
      ) : null}

      <Link
        href="/child/missions"
        className={cn(
          "flex min-h-14 cursor-pointer items-center gap-3 rounded-3xl bg-primary p-4 text-primary-foreground shadow-[0_10px_22px_-8px_rgba(0,104,61,0.35)] transition-transform hover:bg-primary/95 active:scale-[0.99] motion-reduce:active:scale-100",
          playMotion && "motion-safe:animate-child-home-enter",
        )}
        style={enterStyle(220, playMotion)}
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
          <ListTodo className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">Kerjakan misi hari ini</span>
          <span className="block text-xs text-primary-foreground/85">
            Setiap misi yang disetujui menambah energi di dompetmu.
          </span>
        </span>
      </Link>
    </div>
  );
}
