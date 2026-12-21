"use client";

import type { ChildProfile, Goal, Streak } from "@/types/database";
import { ChildAvatar } from "@/components/shared/child-avatar";
import { PointLedgerList } from "@/components/parent/point-ledger-list";
import { ChildEnergyBreakdownView } from "@/components/parent/child-energy-breakdown";
import { PaCard, PaList, PaSection, PaSectionLink } from "@/components/parent/ui/pa-ui";
import type { LedgerEntryRow } from "@/lib/parent/ledger-display";
import type { ChildEnergyBreakdown } from "@/lib/parent/parent-home-data";
import { formatEnergy } from "@/lib/energy/format-energy";
import { ParentPageHeaderSync } from "@/components/layout/parent-page-header-context";

interface ChildDetailViewProps {
  child: ChildProfile;
  ledgerEntries: LedgerEntryRow[];
  streaks: Streak[];
  goals: Goal[];
  breakdown: ChildEnergyBreakdown;
}

const ATTRIBUTES = [
  { key: "attr_discipline", label: "Disiplin", desc: "Misi rutin" },
  { key: "attr_responsibility", label: "Tanggung jawab", desc: "Misi belajar" },
  { key: "attr_independence", label: "Kemandirian", desc: "Kebersihan diri" },
  { key: "attr_care", label: "Kepedulian", desc: "Olahraga & tolong-menolong" },
  { key: "attr_honesty", label: "Kejujuran", desc: "Laporan misi yang jujur" },
] as const;

export function ChildDetailView({
  child,
  ledgerEntries,
  streaks,
  goals,
  breakdown,
}: ChildDetailViewProps) {
  const childAccent = child.home_card_accent || "#8B5CF6";
  const ledgerPreview = ledgerEntries.slice(0, 8);
  const total = breakdown.wallet + breakdown.goals + breakdown.savings + breakdown.gold;
  const level =
    Math.floor(
      (child.attr_discipline +
        child.attr_responsibility +
        child.attr_independence +
        child.attr_care +
        child.attr_honesty) /
        5,
    ) + 1;
  const activeGoals = goals.filter((g) => g.status === "active");
  const activeStreaks = streaks.filter((s) => s.current_streak > 0);

  return (
    <div className="space-y-3">
      <ParentPageHeaderSync
        title={child.name}
        description="Energi, atribut, dan riwayat transaksi."
        backHref="/parent"
        backLabel="Kembali ke beranda"
      />

      <PaCard className="px-3.5 py-3">
        <div className="flex items-center gap-3">
          <ChildAvatar
            name={child.name}
            avatarUrl={child.avatar_url}
            avatarPreference={child.avatar_preference}
            avatarEmoji={child.avatar_emoji}
            accentColor={childAccent}
            className="size-11 shrink-0 rounded-full text-sm font-semibold text-white"
            fallbackSizeClass="text-base"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold text-foreground">{child.name}</p>
            <p className="text-xs text-muted-foreground">Level {level}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-lg font-semibold tabular-nums leading-tight text-foreground">
              {formatEnergy(total)}
              <span className="ml-0.5 text-sm text-amber-600" aria-hidden>
                ⚡
              </span>
            </p>
            <p className="text-[11px] text-muted-foreground">total energi</p>
          </div>
        </div>
        <ChildEnergyBreakdownView breakdown={breakdown} showAll className="mt-2.5" />
      </PaCard>

      <PaSection
        title="Target aktif"
        count={activeGoals.length}
        action={<PaSectionLink href="/parent/targets" className="px-1">Kelola</PaSectionLink>}
      >
        {activeGoals.length === 0 ? (
          <p className="px-0.5 text-xs text-muted-foreground">Belum ada target aktif.</p>
        ) : (
          <PaList>
            {activeGoals.map((g) => {
              const progress =
                g.target_hp > 0 ? Math.min(100, Math.floor((g.current_hp / g.target_hp) * 100)) : 0;
              return (
                <li key={g.id} className="px-3 py-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="min-w-0 truncate text-sm font-medium text-foreground">{g.title}</p>
                    <p className="shrink-0 text-xs tabular-nums text-muted-foreground">
                      {formatEnergy(g.current_hp)}/{formatEnergy(g.target_hp)} ·{" "}
                      <span className="font-medium text-foreground">{progress}%</span>
                    </p>
                  </div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
                    <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
                  </div>
                </li>
              );
            })}
          </PaList>
        )}
      </PaSection>

      <PaSection title="Atribut karakter">
        <PaCard className="space-y-2.5 px-3 py-3">
          {ATTRIBUTES.map((attr) => {
            const val = Number(child[attr.key] ?? 0);
            const width = Math.min(100, Math.max(2, val));
            return (
              <div key={attr.key}>
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="text-foreground">
                    {attr.label}
                    <span className="text-muted-foreground"> · {attr.desc}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">{formatEnergy(val)} XP</span>
                </div>
                <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
                  <div className="h-full rounded-full bg-foreground/70" style={{ width: `${width}%` }} />
                </div>
              </div>
            );
          })}
        </PaCard>
      </PaSection>

      {activeStreaks.length > 0 ? (
        <PaSection title="Streak berjalan" count={activeStreaks.length}>
          <PaList>
            {activeStreaks.map((s) => (
              <li key={s.id} className="flex items-center justify-between px-3 py-2 text-sm">
                <span className="capitalize text-foreground">{s.task_category}</span>
                <span className="tabular-nums text-muted-foreground">
                  {s.current_streak} hari
                  {s.best_streak > s.current_streak ? ` · rekor ${s.best_streak}` : ""}
                </span>
              </li>
            ))}
          </PaList>
        </PaSection>
      ) : null}

      <PaSection
        title="Riwayat energi"
        action={<PaSectionLink href="/parent/ledger">Lihat semua</PaSectionLink>}
      >
        <PointLedgerList entries={ledgerPreview} />
        {ledgerEntries.length > ledgerPreview.length ? (
          <p className="px-0.5 text-xs text-muted-foreground">
            {formatEnergy(ledgerEntries.length - ledgerPreview.length)} transaksi lainnya di buku besar.
          </p>
        ) : null}
      </PaSection>
    </div>
  );
}
