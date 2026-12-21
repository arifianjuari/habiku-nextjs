"use client";

import { PaEmpty, PaList } from "@/components/parent/ui/pa-ui";
import { formatEnergy } from "@/lib/energy/format-energy";
import { cn } from "@/lib/utils";
import {
  formatLedgerDate,
  getLedgerDisplayDetail,
  type LedgerEntryRow,
} from "@/lib/parent/ledger-display";

type PointLedgerListProps = {
  entries: LedgerEntryRow[];
  emptyMessage?: string;
};

export function PointLedgerList({
  entries,
  emptyMessage = "Belum ada transaksi energi yang tercatat.",
}: PointLedgerListProps) {
  if (entries.length === 0) {
    return <PaEmpty title="Belum ada transaksi">{emptyMessage}</PaEmpty>;
  }

  return (
    <PaList>
      {entries.map((entry) => {
        const detail = getLedgerDisplayDetail(entry);
        const positive = entry.amount >= 0;
        return (
          <li key={entry.id} className="flex items-center gap-3 px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{detail.title}</p>
              <p className="truncate text-xs text-muted-foreground">
                {detail.desc} · {formatLedgerDate(entry.created_at)}
              </p>
            </div>
            <span
              className={cn(
                "shrink-0 text-sm font-semibold tabular-nums",
                positive ? "text-emerald-700" : "text-foreground",
              )}
            >
              {positive ? "+" : "−"}
              {formatEnergy(Math.abs(entry.amount))}
            </span>
          </li>
        );
      })}
    </PaList>
  );
}
