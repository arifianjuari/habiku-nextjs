"use client";

import Link from "next/link";

type ParentHomeHeroProps = {
  childrenCount: number;
  activeGoalsCount: number;
  totalTasksCount: number;
  isPrimaryParent: boolean;
  displayName?: string;
  timeGreeting?: string;
};

type StatLinkProps = {
  value: number;
  label: string;
  href: string;
  ariaLabel: string;
};

function StatLink({ value, label, href, ariaLabel }: StatLinkProps) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className="flex min-h-12 cursor-pointer flex-col items-center justify-center gap-1 px-2 py-2.5 text-center text-foreground transition-colors hover:bg-muted/70 active:bg-muted"
    >
      <span className="font-heading text-xl font-bold tabular-nums leading-none">
        {value}
      </span>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
    </Link>
  );
}

export function ParentHomeHero({
  childrenCount,
  activeGoalsCount,
  totalTasksCount,
  isPrimaryParent,
  displayName,
  timeGreeting,
}: ParentHomeHeroProps) {
  return (
    <section
      className="overflow-hidden rounded-2xl border border-border/70 bg-card"
      aria-label="Ringkasan keluarga"
    >
      <div className="flex items-start justify-between gap-2 px-3 pt-3">
        <div className="min-w-0">
          {displayName ? (
            <>
              <p className="text-xs font-medium text-muted-foreground">
                {timeGreeting ?? "Halo"}
              </p>
              <h1 className="truncate font-heading text-lg font-bold leading-tight text-foreground">
                {displayName}
              </h1>
            </>
          ) : (
            <h1 className="font-heading text-lg font-bold text-foreground">Beranda keluarga</h1>
          )}
        </div>
        <span className="shrink-0 rounded-full bg-muted px-2 py-1 text-[11px] font-semibold text-muted-foreground">
          {isPrimaryParent ? "Orang tua utama" : "Orang tua pendamping"}
        </span>
      </div>

      {/* Konsep v2 · K11: target bersama keluarga dibekukan (FamilySharedGoalHero). */}

      <div className="mt-3 grid grid-cols-3 divide-x divide-border border-t border-border">
        <StatLink
          value={childrenCount}
          label="Anak"
          href="/parent/profil-anak"
          ariaLabel={`${childrenCount} profil anak`}
        />
        <StatLink
          value={activeGoalsCount}
          label="Target"
          href="/parent/targets"
          ariaLabel={`${activeGoalsCount} target aktif`}
        />
        <StatLink
          value={totalTasksCount}
          label="Misi"
          href="/parent/tasks"
          ariaLabel={`${totalTasksCount} misi semua anak`}
        />
      </div>
    </section>
  );
}
