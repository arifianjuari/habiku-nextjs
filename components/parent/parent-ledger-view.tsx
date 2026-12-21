"use client";

import { useMemo, useState } from "react";
import { ParentPageHeaderSync } from "@/components/layout/parent-page-header-context";
import { PaEmpty, PaFilterChip } from "@/components/parent/ui/pa-ui";
import { formatEnergy } from "@/lib/energy/format-energy";
import { PointLedgerList } from "@/components/parent/point-ledger-list";
import type { LedgerEntryRow } from "@/lib/parent/ledger-display";
import type { ChildProfile } from "@/types/database";
import { ChildAvatar } from "@/components/shared/child-avatar";

type ParentLedgerViewProps = {
  children: ChildProfile[];
  entriesByProfile: Record<string, LedgerEntryRow[]>;
};

export function ParentLedgerView({ children, entriesByProfile }: ParentLedgerViewProps) {
  const [activeChildId, setActiveChildId] = useState<string | "all">(
    children[0]?.id ?? "all",
  );

  const filteredEntries = useMemo(() => {
    if (activeChildId === "all") {
      return Object.values(entriesByProfile).flat();
    }
    return entriesByProfile[activeChildId] ?? [];
  }, [activeChildId, entriesByProfile]);

  const sortedEntries = useMemo(
    () =>
      [...filteredEntries].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      ),
    [filteredEntries],
  );

  const totalForFilter = sortedEntries.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="space-y-3">
      <ParentPageHeaderSync
        title="Buku Besar Energi"
        description="Semua transaksi energi, per anak."
        backHref="/parent/profil-anak"
        backLabel="Kembali ke profil anak"
      />

      {children.length === 0 ? (
        <PaEmpty title="Belum ada profil anak">
          Tambahkan anak terlebih dahulu di menu Profil Anak.
        </PaEmpty>
      ) : (
        <>
          <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-0.5 scrollbar-none">
            <PaFilterChip active={activeChildId === "all"} onClick={() => setActiveChildId("all")}>
              Semua
            </PaFilterChip>
            {children.map((child) => (
              <PaFilterChip
                key={child.id}
                active={activeChildId === child.id}
                onClick={() => setActiveChildId(child.id)}
              >
                <ChildAvatar name={child.name} avatarUrl={child.avatar_url} avatarPreference={child.avatar_preference} avatarEmoji={child.avatar_emoji} accentColor={child.home_card_accent ?? "#8B5CF6"} className="size-5 shrink-0 rounded-md text-[11px]" fallbackSizeClass="text-[11px]" />
                {child.name.split(" ")[0]}
              </PaFilterChip>
            ))}
          </div>

          <div className="flex items-baseline justify-between px-0.5 text-xs text-muted-foreground">
            <span className="tabular-nums">{formatEnergy(sortedEntries.length)} transaksi</span>
            <span>
              Neto{" "}
              <span className="font-semibold tabular-nums text-foreground">
                {totalForFilter >= 0 ? "+" : "−"}
                {formatEnergy(Math.abs(totalForFilter))} ⚡
              </span>
            </span>
          </div>

          <PointLedgerList entries={sortedEntries} />
        </>
      )}
    </div>
  );
}
