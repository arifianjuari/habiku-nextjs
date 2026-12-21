"use client";

import { useState } from "react";
import { m } from "@/lib/motion";
import { ChildMotionRoot } from "@/components/child/child-motion-root";
import {
  effectiveAnnualBps,
  formatInterestBps,
  interestProjectionLabel,
} from "@/lib/savings/interest";
import { useChildModeStore } from "@/lib/stores/child-mode-store";
import { useChildSavingsData, useInvalidateChildSavings } from "@/lib/hooks/use-child-savings-data";
import { useInvalidateChildTargets } from "@/lib/hooks/use-child-targets-data";
import { useInvalidateChildHome } from "@/lib/hooks/use-child-home-data";
import type { SavingsPocketWithBalance } from "@/lib/savings/types";
import { PageLoadingSkeleton } from "@/components/shared/page-loading-skeleton";
import { ChildFetchingIndicator } from "@/components/shared/child-fetching-indicator";
import { DynamicChildGoldSavingsSection } from "@/components/parent/parent-dynamic-views";
import { ChildPurchaseHistory } from "@/components/child/child-purchase-history";
import { ChildSavingsPocketActions } from "@/components/child/child-savings-pocket-actions";
import {
  KidEmptyState,
  KidPageHeader,
  KidSectionTitle,
} from "@/components/child/ui/kid-ui";
import { formatEnergy } from "@/lib/energy/format-energy";
import { cn } from "@/lib/utils";

type Tab = "pockets" | "gold";

function formatLockDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function PocketHero({ pocket }: { pocket: SavingsPocketWithBalance }) {
  const isTerm = pocket.pocket_type === "term";
  const bps = effectiveAnnualBps(pocket);
  const targetProgress =
    pocket.target_amount && pocket.target_amount > 0
      ? Math.min(100, (pocket.balance / pocket.target_amount) * 100)
      : null;

  return (
    <m.section
      key={pocket.id}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "rounded-[1.75rem] p-5 text-white",
        isTerm
          ? "bg-gradient-to-br from-amber-500 to-orange-600 shadow-[0_5px_0_#c2410c]"
          : "bg-gradient-to-br from-violet-500 to-indigo-600 shadow-[0_5px_0_#4338ca]",
      )}
      aria-labelledby="pocket-hero-name"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p id="pocket-hero-name" className="truncate font-kid text-lg font-semibold text-white/95">
            {pocket.name}
          </p>
          <p className="mt-1 flex items-baseline gap-1.5 font-kid font-bold">
            <span aria-hidden className="text-2xl">⚡</span>
            <span className="text-5xl tabular-nums leading-none">{formatEnergy(pocket.balance)}</span>
          </p>
        </div>
        <span
          aria-hidden
          className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-4xl leading-none"
        >
          {pocket.emoji}
        </span>
      </div>

      {targetProgress !== null ? (
        <div className="mt-4">
          <div className="h-3 overflow-hidden rounded-full bg-white/25">
            <div
              className="h-full rounded-full bg-white transition-[width] duration-700 motion-reduce:transition-none"
              style={{ width: `${targetProgress}%` }}
            />
          </div>
          <p className="mt-1.5 text-sm font-medium text-white/90">
            {Math.floor(targetProgress)}% dari target ⚡ {formatEnergy(pocket.target_amount ?? 0)}
          </p>
        </div>
      ) : null}

      <ul className="mt-4 space-y-2 text-sm">
        {bps > 0 ? (
          <li className="flex items-center gap-2 rounded-2xl bg-white/15 px-3 py-2">
            <span aria-hidden>🌱</span>
            <span>
              Tumbuh <strong>{formatInterestBps(bps)}</strong> per tahun
              {pocket.projected_interest > 0
                ? ` · kira-kira +${formatEnergy(pocket.projected_interest)} ⚡ ${interestProjectionLabel(pocket.projected_interest_months)}`
                : ""}
            </span>
          </li>
        ) : null}
        {pocket.interest_accrued > 0 ? (
          <li className="flex items-center gap-2 rounded-2xl bg-white/15 px-3 py-2">
            <span aria-hidden>🎉</span>
            <span>
              Sudah dapat bunga <strong>+{formatEnergy(pocket.interest_accrued)} ⚡</strong>
            </span>
          </li>
        ) : null}
        {pocket.is_locked && pocket.locked_until ? (
          <li className="flex items-center gap-2 rounded-2xl bg-black/15 px-3 py-2">
            <span aria-hidden>🔒</span>
            <span>Terkunci sampai {formatLockDate(pocket.locked_until)}</span>
          </li>
        ) : null}
      </ul>
      {bps > 0 ? (
        <p className="mt-3 text-xs text-white/85">Bunga dihitung dari saldo harian dan masuk tiap tanggal 1.</p>
      ) : null}
    </m.section>
  );
}

export function ChildSavingsView() {
  const profileId = useChildModeStore((s) => s.profileId);
  const { data, isLoading, isFetching } = useChildSavingsData(profileId);
  const invalidateSavings = useInvalidateChildSavings(profileId ?? "");
  const invalidateTargets = useInvalidateChildTargets(profileId ?? "");
  const invalidateHome = useInvalidateChildHome(profileId ?? "");
  const [activePocketId, setActivePocketId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("pockets");

  if (!profileId) {
    return <p className="text-center text-sm text-stone-600">Pilih profil anak dari Mode Anak terlebih dahulu.</p>;
  }

  if (isLoading && !data) {
    return <PageLoadingSkeleton variant="child" className="min-h-[50vh]" />;
  }

  if (!data) {
    return (
      <KidEmptyState emoji="🙈" title="Tabungan gagal dimuat" className="mt-6">
        Muat ulang halaman, lalu coba lagi.
      </KidEmptyState>
    );
  }

  const refreshAll = () => {
    invalidateSavings();
    invalidateTargets();
    invalidateHome();
  };

  const goldOn = data.gold.goldSavingsEnabled;
  const savingsOn = data.savingsEnabled;
  const showTabs = savingsOn && goldOn;
  const currentTab: Tab = !savingsOn ? "gold" : !goldOn ? "pockets" : tab;

  const pockets = data.pockets;
  const activePocket = pockets.find((p) => p.id === activePocketId) ?? pockets[0] ?? null;
  const totalSaved = pockets.reduce((sum, p) => sum + p.balance, 0);

  const goldSection = (
    <DynamicChildGoldSavingsSection
      profileId={profileId}
      gold={data.gold}
      savableBalance={data.savableBalance}
      walletBalance={data.walletBalance}
      onSuccess={refreshAll}
    />
  );

  return (
    <ChildMotionRoot>
      <div className="relative space-y-5" data-fetching={isFetching ? "" : undefined}>
        <ChildFetchingIndicator isFetching={isFetching && !!data} />

        <KidPageHeader emoji="🐷" tone="violet" title="Tabungan" subtitle="Energi yang ditabung bisa tumbuh." />

        {!savingsOn && !goldOn ? (
          <KidEmptyState emoji="🐷" title="Tabungan belum aktif">
            Minta Papa/Mama mengaktifkannya di Pengaturan.
          </KidEmptyState>
        ) : null}

        {showTabs ? (
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#F3E7D6] p-1" role="tablist" aria-label="Jenis tabungan">
            {(
              [
                { id: "pockets", label: "🐷 Kantong" },
                { id: "gold", label: "🪙 Emas" },
              ] as const
            ).map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={currentTab === id}
                onClick={() => setTab(id)}
                className={cn(
                  "min-h-12 cursor-pointer rounded-xl font-kid text-base font-semibold transition-colors",
                  currentTab === id ? "bg-white text-stone-900 shadow-[0_2px_0_#E9DAC4]" : "text-stone-600 hover:text-stone-900",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}

        {savingsOn && currentTab === "pockets" ? (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-[1.5rem] border-2 border-violet-200 bg-violet-50 p-3.5">
                <p className="text-sm font-semibold text-violet-800">🐷 Di tabungan</p>
                <p className="mt-1 font-kid text-2xl font-bold tabular-nums text-stone-900">
                  {formatEnergy(totalSaved)}
                </p>
              </div>
              <div className="rounded-[1.5rem] border-2 border-amber-200 bg-amber-50 p-3.5">
                <p className="text-sm font-semibold text-amber-800">⚡ Dompet</p>
                <p className="mt-1 font-kid text-2xl font-bold tabular-nums text-stone-900">
                  {formatEnergy(data.walletBalance)}
                </p>
              </div>
            </div>

            {pockets.length === 0 ? (
              <KidEmptyState emoji="🫙" title="Belum ada kantong">
                Minta Papa/Mama membuatkan kantong tabungan dulu.
              </KidEmptyState>
            ) : (
              <>
                {pockets.length > 1 ? (
                  <section aria-labelledby="pocket-picker">
                    <KidSectionTitle id="pocket-picker" emoji="🫙">
                      Kantongku
                    </KidSectionTitle>
                    <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
                      {pockets.map((pocket) => {
                        const selected = pocket.id === activePocket?.id;
                        const isTerm = pocket.pocket_type === "term";
                        return (
                          <button
                            key={pocket.id}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setActivePocketId(pocket.id)}
                            className={cn(
                              "kid-press min-h-28 w-36 shrink-0 cursor-pointer snap-start rounded-[1.5rem] border-2 p-3 text-left",
                              selected
                                ? isTerm
                                  ? "border-amber-400 bg-amber-50 shadow-[0_4px_0_#fbbf24]"
                                  : "border-violet-400 bg-violet-50 shadow-[0_4px_0_#a78bfa]"
                                : "border-[#F0E4D3] bg-white shadow-[0_4px_0_#F0E4D3]",
                            )}
                          >
                            <span className="flex items-center justify-between gap-1">
                              <span aria-hidden className="text-3xl leading-none">
                                {pocket.emoji}
                              </span>
                              {pocket.is_locked ? <span aria-label="Terkunci">🔒</span> : null}
                            </span>
                            <span className="mt-2 block truncate text-sm font-semibold text-stone-800">
                              {pocket.name}
                            </span>
                            <span className="block font-kid text-lg font-semibold tabular-nums text-stone-900">
                              ⚡ {formatEnergy(pocket.balance)}
                            </span>
                            <span className="block text-xs font-medium text-stone-500">
                              {isTerm ? "Deposito" : "Bebas ambil"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ) : null}

                {activePocket ? (
                  <>
                    <PocketHero pocket={activePocket} />
                    {activePocket.reserved > 0 ? (
                      <p className="rounded-2xl border-2 border-amber-200 bg-amber-50 px-3 py-2.5 text-center text-sm font-medium text-amber-900">
                        ⏳ {formatEnergy(activePocket.reserved)} ⚡ menunggu persetujuan Papa/Mama untuk diambil.
                      </p>
                    ) : null}
                    <ChildSavingsPocketActions
                      key={activePocket.id}
                      pocket={activePocket}
                      walletBalance={data.walletBalance}
                      onSuccess={refreshAll}
                    />
                  </>
                ) : null}
              </>
            )}

            <ChildPurchaseHistory purchases={data.purchases} />
          </>
        ) : null}

        {goldOn && currentTab === "gold" ? goldSection : null}
        {!savingsOn ? <ChildPurchaseHistory purchases={data.purchases} /> : null}
      </div>
    </ChildMotionRoot>
  );
}
