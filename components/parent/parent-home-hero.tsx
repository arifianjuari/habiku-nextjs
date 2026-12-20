"use client";

import Link from "next/link";

type ParentHomeHeroProps = {
  childrenCount: number;
  activeGoalsCount: number;
  totalTasksCount: number;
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
      className="flex min-h-12 cursor-pointer flex-col items-center justify-center gap-1 px-2 py-3 text-center text-foreground transition-colors hover:bg-muted/50 active:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
    >
      <span className="font-heading text-xl font-bold tabular-nums leading-none text-primary">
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
}: ParentHomeHeroProps) {
  return (
    <section
      className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_8px_18px_-6px_rgba(15,23,20,0.14)]"
      aria-label="Ringkasan keluarga"
    >
      {/* Bayangan hanya pada kartu utama: ringkasan, aksi, dan profil anak. */}
      <div className="grid grid-cols-3 divide-x divide-border">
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
