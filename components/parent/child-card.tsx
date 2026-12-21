"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useChildModeStore } from "@/lib/stores/child-mode-store";
import { navigateToChildHomeAfterEnter } from "@/lib/child/enter-child-mode-navigation";
import { ChildAvatar } from "@/components/shared/child-avatar";
import { resolveHomeCardAccent } from "@/lib/child/resolve-home-card-accent";
import type { ChildEnergyBreakdown } from "@/lib/parent/parent-home-data";
import { formatEnergy } from "@/lib/energy/format-energy";
import type { ChildProfile, Goal } from "@/types/database";
import { cn } from "@/lib/utils";
import { ChildEnergyBreakdownView } from "@/components/parent/child-energy-breakdown";

interface ChildCardProps {
  child: ChildProfile;
  activeGoal: Goal | null;
  points: number;
  breakdown: ChildEnergyBreakdown;
  className?: string;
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

export function ChildCard({ child, activeGoal, points, breakdown, className }: ChildCardProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const enter = useChildModeStore((s) => s.enter);
  const [navPending, startNav] = useTransition();
  const age = getAge(child.date_of_birth);
  const accentColor = resolveHomeCardAccent(child.home_card_accent, { gender: child.gender });

  const goalPercent =
    activeGoal && activeGoal.target_hp > 0
      ? Math.min(100, Math.floor((activeGoal.current_hp / activeGoal.target_hp) * 100))
      : 0;

  const handleEnterChildMode = () => {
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

  return (
    <article
      className={cn("overflow-hidden rounded-2xl border border-[#D9D0BF] bg-[#FBF9F4]", className)}
      style={{ borderLeftWidth: 4, borderLeftColor: accentColor }}
    >
      <div className="px-[14px] pb-3 pt-3">
        <div className="flex items-center gap-3">
          <ChildAvatar
            name={child.name}
            avatarUrl={child.avatar_url}
            avatarPreference={child.avatar_preference}
            avatarEmoji={child.avatar_emoji}
            accentColor={accentColor}
            className="size-10 shrink-0 rounded-full"
            fallbackSizeClass="text-sm"
          />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[14.5px] font-bold leading-tight text-[#323330]" title={child.name}>
              {child.name}
            </h3>
            <p className="text-[12.5px] text-[#6E6A60]">{age !== null ? `${age} tahun` : "Usia belum diisi"}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[18px] font-bold tabular-nums leading-tight text-[#323330]">
              {formatEnergy(points)}
              <span className="ml-0.5 text-[13px] text-[#4F6844]" aria-hidden>
                ⚡
              </span>
            </p>
            <p className="text-[11px] font-medium text-[#6E6A60]">total energi</p>
          </div>
        </div>

        <ChildEnergyBreakdownView breakdown={breakdown} className="mt-2.5" />

        <div className="mt-2.5 border-t border-[#D9D0BF] pt-2.5">
          {activeGoal ? (
            <div>
              <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                <p className="min-w-0 truncate font-semibold text-[#323330]">
                  <span className="font-medium text-[#6E6A60]">Target: </span>
                  {activeGoal.title}
                </p>
                <p className="shrink-0 tabular-nums text-[#6E6A60]">
                  {formatEnergy(activeGoal.current_hp)}/{formatEnergy(activeGoal.target_hp)} ·{" "}
                  <span className="font-semibold text-[#323330]">{goalPercent}%</span>
                </p>
              </div>
              <div
                className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E7E0D2]"
                role="progressbar"
                aria-valuenow={goalPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Progres target ${activeGoal.title}`}
              >
                <div className="h-full rounded-full bg-[#637B54]" style={{ width: `${goalPercent}%` }} />
              </div>
            </div>
          ) : (
            <p className="text-[12.5px] text-[#6E6A60]">Belum ada target aktif.</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 divide-x divide-[#D9D0BF] border-t border-[#D9D0BF]">
        <button
          type="button"
          disabled={navPending}
          onClick={handleEnterChildMode}
          className="flex min-h-11 cursor-pointer items-center justify-center px-2 text-[13.5px] font-semibold text-[#4F6844] hover:bg-[#E3E8DC] disabled:opacity-50"
        >
          {navPending ? "Membuka…" : "Mode Anak"}
        </button>
        <button
          type="button"
          disabled={navPending}
          onClick={() => navigateTo(activeGoal ? `/parent/goal/${child.id}` : "/parent/targets")}
          className="flex min-h-11 cursor-pointer items-center justify-center px-2 text-[13.5px] font-semibold text-[#323330] hover:bg-[#E7E0D2] disabled:opacity-50"
        >
          {navPending ? "Membuka…" : activeGoal ? "Detail" : "Atur target"}
        </button>
      </div>
    </article>
  );
}
