"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useChildModeStore } from "@/lib/stores/child-mode-store";
import { ChildBroadcastSticky } from "@/components/child/child-broadcast-sticky";
import { ChildDailyTipStrip } from "@/components/child/child-daily-tip-strip";
import { ChildAvatar } from "@/components/shared/child-avatar";
import { PageLoadingSkeleton } from "@/components/shared/page-loading-skeleton";
import { ChildFetchingIndicator } from "@/components/shared/child-fetching-indicator";
import {
  KID_TONES,
  KidCard,
  KidEmptyState,
  KidLinkButton,
  KidRing,
  KidSectionTitle,
} from "@/components/child/ui/kid-ui";
import { useChildHomeData } from "@/lib/hooks/use-child-home-data";
import {
  buildChildHeroGradient,
  resolveHomeCardAccent,
} from "@/lib/child/resolve-home-card-accent";
import type { ChildHomeData } from "@/lib/child/fetch-child-data";
import { formatEnergy } from "@/lib/energy/format-energy";
import { MONEY_KINDS, type MoneyKind } from "@/lib/child/money-kinds";
import { cn } from "@/lib/utils";

type ChildHomeViewProps = {
  initialData?: ChildHomeData;
};

function enterStyle(delayMs: number, enabled: boolean): CSSProperties | undefined {
  return enabled ? { animationDelay: `${delayMs}ms` } : undefined;
}

function greetingForHour(hour: number): string {
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

function jakartaHour(): number {
  const hour = new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    hourCycle: "h23",
    timeZone: "Asia/Jakarta",
  }).format(new Date());
  return Number(hour);
}

export function ChildHomeView({ initialData }: ChildHomeViewProps = {}) {
  const { profileId, profileName } = useChildModeStore();
  const { data, isLoading, isFetching } = useChildHomeData(profileId, initialData);
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  if (!hasMounted || !profileId || (isLoading && !data)) {
    return <PageLoadingSkeleton variant="child" className="min-h-[50vh]" />;
  }

  if (!data) {
    return (
      <KidEmptyState emoji="🙈" title="Beranda gagal dimuat" className="mt-6">
        Muat ulang halaman, lalu coba lagi.
      </KidEmptyState>
    );
  }

  const {
    child,
    activeGoal,
    otherActiveGoalCount,
    totalPoints,
    missionsDoneLast7Days,
    missionsToday,
    savingsBalance,
    goalsBalance,
    goldValueEnergy,
    savingsEnabled,
    goldEnabled,
  } = data;
  const { personalStickyMessage, familyBroadcastMessage, dailyTip, settings } = data.engagement;
  const childAccent = resolveHomeCardAccent(child?.home_card_accent, {
    gender: child?.gender,
    fallback: "#10B981",
  });
  const firstName = (profileName || "Petualang").split(" ")[0];
  const playMotion = settings.microAnimEnabled;
  const enter = playMotion ? "motion-safe:animate-child-home-enter" : undefined;

  // Hartaku: semua energi anak, di mana pun tempatnya.
  const parts: { kind: MoneyKind; amount: number; approx?: boolean }[] = [
    { kind: "wallet", amount: Math.max(0, totalPoints) },
    { kind: "goals", amount: goalsBalance },
  ];
  if (savingsEnabled || savingsBalance > 0) parts.push({ kind: "savings", amount: savingsBalance });
  if (goldEnabled || goldValueEnergy > 0) {
    parts.push({ kind: "gold", amount: goldValueEnergy, approx: true });
  }
  const totalEnergy = parts.reduce((sum, part) => sum + part.amount, 0);

  const goalPercent = activeGoal && activeGoal.target_hp > 0
    ? Math.min(100, (activeGoal.current_hp / activeGoal.target_hp) * 100)
    : 0;
  const remainingEnergy = activeGoal
    ? Math.max(0, activeGoal.target_hp - activeGoal.current_hp)
    : 0;
  const goalReady = Boolean(activeGoal && activeGoal.current_hp >= activeGoal.target_hp);

  const missionPercent =
    missionsToday.total > 0 ? (missionsToday.done / missionsToday.total) * 100 : 0;
  const missionsLeft = Math.max(
    0,
    missionsToday.total - missionsToday.done - missionsToday.pending,
  );
  const allMissionsDone = missionsToday.total > 0 && missionsLeft === 0;

  return (
    <div className="relative space-y-4" data-fetching={isFetching ? "" : undefined}>
      <ChildFetchingIndicator isFetching={isFetching && !!data} />

      {/* Sapaan + Hartaku: titik fokus beranda. */}
      <section
        className={cn(
          "overflow-hidden rounded-[2rem] border-2 border-white p-4 shadow-[0_6px_0_rgba(120,90,50,0.12)]",
          enter,
        )}
        style={{ backgroundImage: buildChildHeroGradient(childAccent), ...enterStyle(0, playMotion) }}
        aria-labelledby="child-home-greeting"
      >
        <div className="flex items-center gap-3">
          <ChildAvatar
            name={profileName || "Anak"}
            avatarUrl={child?.avatar_url || null}
            avatarPreference={child?.avatar_preference}
            avatarEmoji={child?.avatar_emoji}
            accentColor={childAccent}
            plain
            className={cn(
              "size-16 shrink-0 rounded-[1.25rem] border-2 border-white bg-white text-xl font-bold shadow-[0_3px_0_rgba(0,0,0,0.08)]",
              playMotion && "motion-safe:animate-child-home-pop",
            )}
            fallbackSizeClass="text-3xl"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-stone-700">{greetingForHour(jakartaHour())},</p>
            <h1
              id="child-home-greeting"
              className="truncate font-kid text-3xl font-bold leading-tight text-stone-900"
            >
              {firstName}! <span aria-hidden>👋</span>
            </h1>
          </div>
        </div>
        {familyBroadcastMessage ? (
          <p className="mt-3 rounded-2xl bg-white/70 px-3 py-2 text-sm leading-relaxed text-stone-800">
            📣 {familyBroadcastMessage}
          </p>
        ) : null}

        <div className="mt-4 rounded-[1.5rem] bg-white p-4 shadow-[0_3px_0_rgba(0,0,0,0.06)]">
          <p className="text-sm font-semibold text-stone-600">Semua energimu</p>
          <p className="mt-0.5 flex items-baseline gap-1.5 font-kid font-bold text-stone-900">
            <span aria-hidden className="text-2xl">⚡</span>
            <span className="text-4xl tabular-nums leading-none">{formatEnergy(totalEnergy)}</span>
          </p>

          {totalEnergy > 0 ? (
            <div
              className="mt-3 flex h-3.5 w-full gap-1 overflow-hidden rounded-full"
              role="img"
              aria-label={parts
                .map((p) => `${MONEY_KINDS[p.kind].label} ${formatEnergy(p.amount)}`)
                .join(", ")}
            >
              {parts
                .filter((p) => p.amount > 0)
                .map((p) => (
                  <span
                    key={p.kind}
                    className={cn("h-full rounded-full", KID_TONES[MONEY_KINDS[p.kind].tone].fill)}
                    style={{ flexGrow: p.amount, flexBasis: 0, minWidth: 8 }}
                  />
                ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-stone-600">
              Selesaikan misi pertamamu untuk mulai mengumpulkan energi.
            </p>
          )}

          <ul className="mt-3 grid grid-cols-2 gap-2">
            {parts.map((p) => {
              const kind = MONEY_KINDS[p.kind];
              const tone = KID_TONES[kind.tone];
              return (
                <li key={p.kind}>
                  <Link
                    href={kind.href}
                    className={cn(
                      "flex min-h-14 items-center gap-2 rounded-2xl px-3 py-2 transition-colors hover:brightness-[0.98]",
                      tone.soft,
                    )}
                  >
                    <span aria-hidden className="text-xl leading-none">
                      {kind.emoji}
                    </span>
                    <span className="min-w-0">
                      <span className={cn("block text-xs font-semibold", tone.text)}>{kind.label}</span>
                      <span className="block font-kid text-lg font-semibold tabular-nums leading-tight text-stone-900">
                        {p.approx && p.amount > 0 ? "≈" : ""}
                        {formatEnergy(p.amount)}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {personalStickyMessage ? (
        <div className={enter} style={enterStyle(60, playMotion)}>
          <ChildBroadcastSticky
            profileId={profileId}
            message={personalStickyMessage}
            microAnimEnabled={settings.microAnimEnabled}
          />
        </div>
      ) : null}

      {/* Misi hari ini: kemajuan nyata, tanpa hitungan beruntun yang bikin cemas. */}
      <KidCard className={enter} style={enterStyle(120, playMotion)} aria-labelledby="child-home-missions">
        <KidSectionTitle id="child-home-missions" emoji="✅">
          Misi hari ini
        </KidSectionTitle>
        {missionsToday.total === 0 ? (
          <p className="text-base text-stone-600">
            Belum ada misi. Ajak Papa/Mama membuat misi, atau ajukan misi sendiri.
          </p>
        ) : (
          <div className="flex items-center gap-4">
            <KidRing value={missionPercent} tone="green" label="Misi hari ini selesai" size={84} stroke={10}>
              <span className="font-kid text-xl font-bold tabular-nums text-stone-900">
                {missionsToday.done}
                <span className="text-sm text-stone-500">/{missionsToday.total}</span>
              </span>
            </KidRing>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-kid text-lg font-semibold leading-snug text-stone-900">
                {allMissionsDone
                  ? missionsToday.pending > 0
                    ? "Semua sudah dikirim! 🙌"
                    : "Semua misi beres! 🎉"
                  : missionsLeft === 1
                    ? "Tinggal 1 misi lagi"
                    : `Ada ${missionsLeft} misi menunggumu`}
              </p>
              {missionsToday.pending > 0 ? (
                <p className="text-sm text-stone-600">
                  ⏳ {missionsToday.pending} sedang dicek Papa/Mama
                </p>
              ) : null}
              {missionsDoneLast7Days > 0 ? (
                <p className="text-sm text-stone-600">
                  ⭐ {missionsDoneLast7Days} misi selesai minggu ini
                </p>
              ) : null}
            </div>
          </div>
        )}
        <KidLinkButton href="/child/missions" tone="green" block className="mt-4">
          {missionsToday.total === 0 ? "Buka misi" : allMissionsDone ? "Lihat misi" : "Kerjakan misi"}
          <ChevronRight className="size-5" aria-hidden />
        </KidLinkButton>
      </KidCard>

      {activeGoal ? (
        <KidCard className={enter} style={enterStyle(180, playMotion)} aria-labelledby="child-home-goal">
          <KidSectionTitle id="child-home-goal" emoji="🎯">
            {goalReady ? "Hadiahmu siap!" : "Target utamaku"}
          </KidSectionTitle>
          <div className="flex items-center gap-4">
            <KidRing value={goalPercent} tone="rose" label={`Progres ${activeGoal.title}`} size={84} stroke={10}>
              <span className="font-kid text-lg font-bold tabular-nums text-stone-900">
                {goalReady ? "🎁" : `${Math.floor(goalPercent)}%`}
              </span>
            </KidRing>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 font-kid text-lg font-semibold leading-snug text-stone-900">
                {activeGoal.title}
              </p>
              <p className="mt-0.5 text-sm tabular-nums text-stone-600">
                ⚡ {formatEnergy(activeGoal.current_hp)} / {formatEnergy(activeGoal.target_hp)}
              </p>
            </div>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-stone-700">
            {goalReady
              ? "Energinya sudah cukup. Buka Target untuk klaim hadiah ke Papa atau Mama."
              : totalPoints >= remainingEnergy
                ? `Kurang ${formatEnergy(remainingEnergy)} ⚡ lagi. Isi dompetmu sudah cukup, pindahkan di halaman Target!`
                : totalPoints > 0
                  ? `Kurang ${formatEnergy(remainingEnergy)} ⚡ lagi. Pindahkan isi dompet ke target, lalu kerjakan misi untuk menambahnya.`
                  : `Kurang ${formatEnergy(remainingEnergy)} ⚡ lagi. Kerjakan misi untuk mengisi dompet, lalu pindahkan ke target ini.`}
          </p>
          <KidLinkButton
            href="/child/targets"
            tone={goalReady ? "rose" : "plain"}
            block
            className="mt-4"
          >
            {goalReady
              ? "Klaim hadiah"
              : otherActiveGoalCount > 0
                ? `Lihat semua target (${otherActiveGoalCount + 1})`
                : "Buka target"}
            <ChevronRight className="size-5" aria-hidden />
          </KidLinkButton>
        </KidCard>
      ) : (
        <div className={enter} style={enterStyle(180, playMotion)}>
          <KidEmptyState
            emoji="🎯"
            title="Belum ada target hadiah"
            action={
              <KidLinkButton href="/child/targets" tone="rose">
                Buka target
              </KidLinkButton>
            }
          >
            Pilih hadiah impianmu bersama Papa atau Mama, lalu isi pelan-pelan dengan energi dari dompet.
          </KidEmptyState>
        </div>
      )}

      {settings.dailyTipEnabled && dailyTip ? (
        <div className={enter} style={enterStyle(240, playMotion)}>
          <ChildDailyTipStrip tip={dailyTip} microAnimEnabled={settings.microAnimEnabled} />
        </div>
      ) : null}
    </div>
  );
}
