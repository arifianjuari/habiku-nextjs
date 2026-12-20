"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useChildModeStore } from "@/lib/stores/child-mode-store";
import { navigateToChildHomeAfterEnter } from "@/lib/child/enter-child-mode-navigation";
import { Button } from "@/components/ui/button";
import { Zap, Target, Play, ChevronRight } from "lucide-react";
import type { ChildProfile, Goal } from "@/types/database";
import { ChildAvatar } from "@/components/shared/child-avatar";
import {
  buildParentChildCardHeaderWash,
  buildParentChildCardProgressGradient,
  hexToRgbString,
  resolveHomeCardAccent,
} from "@/lib/child/resolve-home-card-accent";
import { cn } from "@/lib/utils";

interface ChildCardProps {
  child: ChildProfile;
  activeGoal: Goal | null;
  points: number;
  className?: string;
  /** Tampilan padat untuk carousel beranda */
  compact?: boolean;
}

function getAge(dobString: string | null): number | null {
  if (!dobString) return null;
  const today = new Date();
  const birthDate = new Date(dobString);
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
  return age;
}

function genderShort(gender: ChildProfile["gender"]): string | null {
  if (gender === "female") return "Perempuan";
  if (gender === "male") return "Laki-laki";
  return null;
}

export function ChildCard({
  child,
  activeGoal,
  points,
  className,
  compact = false,
}: ChildCardProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const enter = useChildModeStore((s) => s.enter);
  const [navPending, startNav] = useTransition();
  const age = getAge(child.date_of_birth);
  const genderLabel = genderShort(child.gender);
  const accentColor = resolveHomeCardAccent(child.home_card_accent, {
    gender: child.gender,
  });
  const accentRgb = hexToRgbString(accentColor);

  const goalPercent = activeGoal
    ? Math.min(100, Math.round((activeGoal.current_hp / activeGoal.target_hp) * 100))
    : 0;

  const handleEnterChildModeDirect = () => {
    startNav(async () => {
      enter(child.id, child.name);
      await navigateToChildHomeAfterEnter(queryClient, child.id, router);
    });
  };

  const navigateTo = (href: string) => {
    startNav(() => {
      router.push(href);
    });
  };

  if (compact) {
    return (
      <article
        className={cn(
          "flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_8px_18px_-6px_rgba(15,23,20,0.14)]",
          className,
        )}
      >
        {/* Bayangan hanya pada kartu utama: ringkasan, aksi, dan profil anak. */}
        <div
          className="px-3 pb-2.5 pt-3"
          style={{ background: buildParentChildCardHeaderWash(accentColor) }}
        >
          <div className="flex items-center gap-2.5">
            <ChildAvatar
              name={child.name}
              avatarUrl={child.avatar_url}
              avatarPreference={child.avatar_preference}
              avatarEmoji={child.avatar_emoji}
              accentColor={accentColor}
              plain
              className="size-10 shrink-0 rounded-full"
              fallbackSizeClass="text-sm"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3
                  className="truncate font-heading text-sm font-bold leading-tight text-foreground"
                  title={child.name}
                >
                  {child.name}
                </h3>
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-amber-800">
                  <Zap className="size-3 fill-amber-700 text-amber-700" aria-hidden />
                  {points}
                  <span className="sr-only"> energi</span>
                </span>
              </div>
              <p className="truncate text-[11px] leading-tight text-muted-foreground">
                {age !== null ? `${age} tahun` : "Usia belum diisi"}
                {genderLabel ? ` · ${genderLabel}` : ""}
              </p>
            </div>
          </div>

          {activeGoal ? (
            <div className="mt-2.5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 truncate text-xs font-semibold text-foreground">
                  {activeGoal.title}
                </p>
                <p className="shrink-0 text-[11px] font-medium tabular-nums text-muted-foreground">
                  {activeGoal.current_hp}/{activeGoal.target_hp}
                  <span className="ml-1 text-foreground">{goalPercent}%</span>
                </p>
              </div>
              <div
                className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuenow={goalPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Progres target ${activeGoal.title}: ${activeGoal.current_hp} dari ${activeGoal.target_hp} energi`}
              >
                <div
                  className="h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
                  style={{
                    width: `${goalPercent}%`,
                    background: buildParentChildCardProgressGradient(accentColor),
                  }}
                />
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigateTo("/parent/targets")}
              disabled={navPending}
              className="mt-1 flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 text-left transition-colors hover:text-foreground active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="text-xs text-muted-foreground">Belum ada target aktif</span>
              <span className="shrink-0 text-xs font-semibold text-primary">Atur target</span>
            </button>
          )}
        </div>

        <div className="mt-auto grid grid-cols-2 divide-x divide-border border-t border-border">
          <button
            type="button"
            disabled={navPending}
            onClick={handleEnterChildModeDirect}
            className="flex min-h-11 cursor-pointer items-center justify-center px-2 text-sm font-semibold text-primary transition-colors hover:bg-muted/70 active:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            {navPending ? "Membuka…" : "Mode Anak"}
          </button>
          <button
            type="button"
            disabled={navPending}
            onClick={() => navigateTo(`/parent/goal/${child.id}`)}
            className="flex min-h-11 cursor-pointer items-center justify-center px-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted/70 active:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            {navPending ? "Membuka…" : "Detail"}
          </button>
        </div>
      </article>
    );
  }

  return (
    <article
      className={cn(
        "flex h-full w-full flex-col overflow-hidden rounded-3xl bg-card shadow-md ring-1 ring-border/60",
        className,
      )}
    >
      <div
        className="flex items-center gap-3 px-4 pb-3 pt-4"
        style={{ background: buildParentChildCardHeaderWash(accentColor) }}
      >
        <ChildAvatar
          name={child.name}
          avatarUrl={child.avatar_url}
          avatarPreference={child.avatar_preference}
          avatarEmoji={child.avatar_emoji}
          accentColor={accentColor}
          className="size-14 shrink-0 rounded-2xl ring-2 ring-white/80 shadow-sm"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3
              className="truncate font-heading text-base font-extrabold leading-tight text-foreground"
              title={child.name}
            >
              {child.name}
            </h3>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-1 text-sm font-black tabular-nums text-amber-950 ring-1 ring-amber-300/50">
              <Zap className="size-4 fill-amber-500 text-amber-500" aria-hidden />
              {points}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {age !== null ? `${age} tahun` : "Usia belum diisi"}
            {genderLabel ? ` · ${genderLabel}` : ""}
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-center border-t border-border/50 px-4 py-3">
        {activeGoal ? (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  Target hadiah
                </p>
                <p className="flex items-center gap-1 truncate text-sm font-bold text-foreground">
                  <Target className="size-3.5 shrink-0 text-rose-500" aria-hidden />
                  {activeGoal.title}
                </p>
              </div>
              <span className="shrink-0 rounded-lg bg-rose-50 px-2 py-0.5 text-xs font-black tabular-nums text-rose-700">
                {goalPercent}%
              </span>
            </div>
            <div
              className="h-2.5 w-full overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={goalPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Progres target ${activeGoal.title}: ${activeGoal.current_hp} dari ${activeGoal.target_hp} energi`}
            >
              <div
                className="h-full rounded-full transition-all duration-500 motion-reduce:transition-none"
                style={{
                  width: `${goalPercent}%`,
                  background: buildParentChildCardProgressGradient(accentColor),
                }}
              />
            </div>
            <p className="text-[11px] font-medium text-muted-foreground tabular-nums">
              {activeGoal.current_hp} / {activeGoal.target_hp} energi terkumpul
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => navigateTo("/parent/targets")}
            disabled={navPending}
            className="flex w-full items-center justify-between gap-2 rounded-2xl border border-dashed border-border px-3 py-3 text-left transition-colors hover:bg-muted/40"
          >
            <span className="text-xs text-muted-foreground">Belum ada target aktif</span>
            <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-bold text-primary">
              Atur target
              <ChevronRight className="size-3.5" aria-hidden />
            </span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-border/50 bg-muted/20 p-3">
        <Button
          type="button"
          size="sm"
          disabled={navPending}
          onClick={handleEnterChildModeDirect}
          className="h-11 rounded-xl border-0 text-sm font-bold text-white shadow-sm"
          style={{ backgroundColor: accentRgb }}
        >
          <Play className="size-4 fill-white" aria-hidden />
          {navPending ? "Membuka…" : "Mode Anak"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={navPending}
          onClick={() => navigateTo(`/parent/goal/${child.id}`)}
          className="h-11 rounded-xl bg-card text-sm font-bold"
        >
          {navPending ? "Membuka…" : "Lihat detail"}
        </Button>
      </div>
    </article>
  );
}
