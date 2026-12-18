"use client";

import { useMemo, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Link from "next/link";
import { Coins, RefreshCw, Settings2, TrendingDown, TrendingUp } from "lucide-react";
import type { ChildProfile } from "@/types/database";
import type { ParentGoldSavingsData } from "@/lib/gold/types";
import { formatGoldQuantity, energyForSellMilli } from "@/lib/gold/units";
import { MARKET_SPREAD_RATIO } from "@/lib/gold/market-price";
import { refreshGoldMarketPriceAction } from "@/app/parent/savings/actions";
import { formatRupiah } from "@/lib/energy";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
      <section className="space-y-2" aria-label="Tabung Emas">
        <h2 className="px-0.5 text-xs font-bold text-muted-foreground">Tabung Emas</h2>
        <Card className="rounded-2xl border border-dashed border-amber-200 bg-amber-50/20">
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-amber-100 text-2xl">
              🪙
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-foreground">Tabung Emas nonaktif</p>
              <p className="max-w-xs text-xs text-muted-foreground text-pretty">
                Aktifkan fitur agar anak bisa beli dan jual emas virtual dengan energi.
              </p>
            </div>
            <Link
              href="/parent/settings/engagement"
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-amber-200 bg-white px-4 text-xs font-bold text-amber-900 shadow-sm transition-colors hover:bg-amber-50"
            >
              <Settings2 className="size-4" aria-hidden />
              Pengaturan Engagement
            </Link>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="space-y-3" aria-label="Tabung Emas">
      <div className="space-y-0.5 px-0.5">
        <h2 className="text-xs font-bold text-muted-foreground">Tabung Emas</h2>
        <p className="text-[10px] leading-snug text-muted-foreground text-pretty">
          Toko emas keluarga — anak ajukan beli/jual; Papa/Mama setujui dulu.
        </p>
      </div>

      <Card className="overflow-hidden rounded-2xl border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-orange-50/40 shadow-sm">
        <CardContent className="space-y-4 p-4">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Coins className="size-5" aria-hidden />
            </div>
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-bold text-amber-950">Harga emas hari ini</p>
              <p className="text-[10px] text-amber-900/70 text-pretty">
                Mengikuti harga emas dunia, diperbarui otomatis sekali sehari. Mendukung pecahan.
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3">
            <div className="space-y-1 rounded-xl bg-white/80 p-3 ring-1 ring-amber-200/60">
              <dt className="flex items-center gap-1.5 text-[11px] font-bold text-amber-900">
                <TrendingUp className="size-3.5 text-amber-600" aria-hidden />
                Anak beli
              </dt>
              <dd className="text-lg font-black tabular-nums text-amber-950">
                {gold.prices.sellPriceEnergy.toLocaleString("id-ID")} ⚡
              </dd>
              <dd className="text-[10px] text-muted-foreground">per 1 {unitLabel}</dd>
            </div>
            <div className="space-y-1 rounded-xl bg-white/80 p-3 ring-1 ring-amber-200/60">
              <dt className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-900">
                <TrendingDown className="size-3.5 text-emerald-600" aria-hidden />
                Anak jual
              </dt>
              <dd className="text-lg font-black tabular-nums text-emerald-950">
                {gold.prices.buyPriceEnergy.toLocaleString("id-ID")} ⚡
              </dd>
              <dd className="text-[10px] text-muted-foreground">per 1 {unitLabel}</dd>
            </div>
          </dl>

          <p className="text-[10px] leading-snug text-amber-900/70 text-pretty">
            {gold.marketIdrPerGram
              ? `Acuan emas dunia ${formatRupiah(gold.marketIdrPerGram)}/gram (bukan Antam). `
              : "Harga acuan belum pernah diambil. "}
            Dengan kurs keluarga 1 ⚡ = {formatRupiah(gold.energyRateIdr)}; harga beli anak{" "}
            {spreadPercent}% di atas acuan, harga jual {spreadPercent}% di bawah.
            {gold.priceUpdatedAt ? ` Terakhir diperbarui ${formatTxDate(gold.priceUpdatedAt)}.` : ""}
          </p>

          <div className="grid gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isRefreshing}
              onClick={handleRefreshMarket}
              className="h-10 w-full rounded-xl border-amber-300 bg-white font-bold text-amber-950 hover:bg-amber-50"
            >
              <span className={cn("inline-flex", isRefreshing && "animate-spin")} aria-hidden>
                <RefreshCw className="size-4" />
              </span>
              {isRefreshing ? "Mengambil harga…" : "Perbarui harga pasar"}
            </Button>
            <Link
              href="/parent/settings/engagement"
              className="text-center text-[11px] font-semibold text-amber-900 underline-offset-2 hover:underline"
            >
              Ubah kurs energi keluarga
            </Link>
          </div>
        </CardContent>
      </Card>

      {activeChild ? (
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-amber-100 bg-white px-3 py-2.5 shadow-sm">
            <p className="text-[10px] font-medium text-muted-foreground">
              Saldo {activeChild.name}
            </p>
            <p className="mt-1 font-heading text-lg font-black tabular-nums text-amber-800">
              {formatGoldQuantity(activeQuantityMilli, unitLabel, { maxDecimals: 3 })}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-100 bg-white px-3 py-2.5 shadow-sm">
            <p className="text-[10px] font-medium text-muted-foreground">Estimasi jual</p>
            <p className="mt-1 font-heading text-lg font-black tabular-nums text-emerald-700">
              {estimatedSell}
              <span className="ml-1 text-xs font-bold text-muted-foreground">⚡</span>
            </p>
          </div>
        </div>
      ) : null}

      <div className="space-y-2">
        <h3 className="px-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          Riwayat transaksi
        </h3>
        {activeChildTransactions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-amber-100 bg-white/60 px-4 py-6 text-center text-xs text-muted-foreground">
            Belum ada transaksi emas{activeChild ? ` untuk ${activeChild.name}` : ""}.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {activeChildTransactions.map((tx) => (
              <li
                key={tx.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-white px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-foreground">
                    {tx.kind === "buy" ? "Beli emas" : "Jual emas"} ·{" "}
                    {formatGoldQuantity(tx.quantityMilli, unitLabel)}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{formatTxDate(tx.created_at)}</p>
                </div>
                <p
                  className={cn(
                    "shrink-0 font-bold tabular-nums",
                    tx.kind === "buy" ? "text-amber-700" : "text-emerald-700",
                  )}
                >
                  {tx.kind === "buy" ? "-" : "+"}
                  {tx.energy_amount} ⚡
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
