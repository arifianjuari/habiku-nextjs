"use client";

import { useMemo, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Link from "next/link";
import { Coins, RefreshCw, Settings2 } from "lucide-react";
import type { ChildProfile } from "@/types/database";
import type { ParentGoldSavingsData } from "@/lib/gold/types";
import { formatGoldQuantity, energyForSellMilli } from "@/lib/gold/units";
import { MARKET_SPREAD_RATIO } from "@/lib/gold/market-price";
import { refreshGoldMarketPriceAction } from "@/app/parent/savings/actions";
import { formatRupiah } from "@/lib/energy";
import { formatEnergy } from "@/lib/energy/format-energy";
import { PaCard, PaEmpty, PaList, PaSection, PaStatGrid } from "@/components/parent/ui/pa-ui";
import { cn } from "@/lib/utils";

type ParentGoldSavingsSectionProps = {
  gold: ParentGoldSavingsData;
  children: ChildProfile[];
  activeChildId: string;
};

function formatTxDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ParentGoldSavingsSection({
  gold,
  children,
  activeChildId,
}: ParentGoldSavingsSectionProps) {
  const queryClient = useQueryClient();
  const [isRefreshing, startRefresh] = useTransition();
  const spreadPercent = Math.round(MARKET_SPREAD_RATIO * 100);

  const refreshGoldQueries = () => {
    void queryClient.invalidateQueries({ queryKey: ["parent", "savings"] });
    void queryClient.invalidateQueries({ queryKey: ["child"] });
  };

  const unitLabel = gold.prices.unitLabel;
  const activeChild = children.find((c) => c.id === activeChildId);
  const activeQuantityMilli = gold.holdingsByProfile[activeChildId] ?? 0;
  const estimatedSell = energyForSellMilli(activeQuantityMilli, gold.prices.buyPriceEnergy);

  const activeChildTransactions = useMemo(
    () => gold.transactions.filter((tx) => tx.profile_id === activeChildId).slice(0, 8),
    [gold.transactions, activeChildId],
  );

  const handleRefreshMarket = () => {
    startRefresh(async () => {
      const res = await refreshGoldMarketPriceAction();
      if ("error" in res && res.error) {
        toast.error(res.error);
        return;
      }
      refreshGoldQueries();
      toast.success("Harga emas diperbarui dari pasar.");
    });
  };

  if (!gold.goldSavingsEnabled) {
    return (
      <PaSection title="Tabung emas">
        <PaEmpty
          title="Tabung emas nonaktif"
          icon={<Coins className="size-5" aria-hidden />}
          action={
            <Link
              href="/parent/settings/engagement"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
            >
              <Settings2 className="size-4" aria-hidden />
              Pengaturan fitur
            </Link>
          }
        >
          Aktifkan agar anak bisa beli dan jual emas virtual dengan energi.
        </PaEmpty>
      </PaSection>
    );
  }

  return (
    <PaSection title="Tabung emas">
      {activeChild ? (
        <PaStatGrid
          items={[
            {
              label: `Emas ${activeChild.name.split(" ")[0]}`,
              value: formatGoldQuantity(activeQuantityMilli, unitLabel, { maxDecimals: 3 }),
            },
            { label: "Nilai jual (≈)", value: `${formatEnergy(estimatedSell)} ⚡` },
          ]}
        />
      ) : null}

      <PaCard className="divide-y divide-border">
        <dl className="grid grid-cols-2 divide-x divide-border">
          <div className="px-3 py-2.5">
            <dt className="text-[11px] font-medium text-muted-foreground">Harga anak beli</dt>
            <dd className="text-sm font-semibold tabular-nums text-foreground">
              {formatEnergy(gold.prices.sellPriceEnergy)} ⚡
              <span className="font-normal text-muted-foreground"> /{unitLabel}</span>
            </dd>
          </div>
          <div className="px-3 py-2.5">
            <dt className="text-[11px] font-medium text-muted-foreground">Harga anak jual</dt>
            <dd className="text-sm font-semibold tabular-nums text-foreground">
              {formatEnergy(gold.prices.buyPriceEnergy)} ⚡
              <span className="font-normal text-muted-foreground"> /{unitLabel}</span>
            </dd>
          </div>
        </dl>
        <p className="px-3 py-2.5 text-xs leading-relaxed text-muted-foreground text-pretty">
          {gold.marketIdrPerGram
            ? `Acuan emas dunia ${formatRupiah(gold.marketIdrPerGram)}/gram (bukan Antam). `
            : "Harga acuan belum pernah diambil. "}
          Kurs keluarga 1 ⚡ = {formatRupiah(gold.energyRateIdr)}; harga beli anak {spreadPercent}% di
          atas acuan, harga jual {spreadPercent}% di bawah.
          {gold.priceUpdatedAt ? ` Diperbarui ${formatTxDate(gold.priceUpdatedAt)}.` : ""}
        </p>
        <div className="flex items-center gap-1 px-1.5 py-1">
          <button
            type="button"
            disabled={isRefreshing}
            onClick={handleRefreshMarket}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-primary transition-colors hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw className={cn("size-4", isRefreshing && "animate-spin")} aria-hidden />
            {isRefreshing ? "Mengambil harga…" : "Perbarui harga"}
          </button>
          <Link
            href="/parent/settings/engagement"
            className="ml-auto inline-flex min-h-11 items-center rounded-lg px-2 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            Ubah kurs energi
          </Link>
        </div>
      </PaCard>

      {activeChildTransactions.length === 0 ? (
        <p className="px-0.5 text-xs text-muted-foreground">
          Belum ada transaksi emas{activeChild ? ` untuk ${activeChild.name}` : ""}.
        </p>
      ) : (
        <PaList aria-label="Riwayat transaksi emas">
          {activeChildTransactions.map((tx) => (
            <li key={tx.id} className="flex items-center justify-between gap-2 px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">
                  {tx.kind === "buy" ? "Beli" : "Jual"} {formatGoldQuantity(tx.quantityMilli, unitLabel)}
                </p>
                <p className="text-xs text-muted-foreground">{formatTxDate(tx.created_at)}</p>
              </div>
              <p
                className={cn(
                  "shrink-0 text-sm font-semibold tabular-nums",
                  tx.kind === "buy" ? "text-foreground" : "text-emerald-700",
                )}
              >
                {tx.kind === "buy" ? "−" : "+"}
                {formatEnergy(tx.energy_amount)} ⚡
              </p>
            </li>
          ))}
        </PaList>
      )}
    </PaSection>
  );
}
