import {
  FLEXIBLE_PROJECTION_MONTHS,
  monthsRemainingUntil,
  projectedInterestTotal,
} from "@/lib/savings/interest";
import { RPC } from "@/lib/database/rpc";
import type { SavingsPocketRow, SavingsPocketWithBalance } from "@/lib/savings/types";
import type { createClient } from "@/lib/supabase/server";
import type { AppSupabaseClient } from "@/lib/supabase/types";

type SavingsSupabaseClient = AppSupabaseClient | Awaited<ReturnType<typeof createClient>>;

/**
 * Baris dari RPC savings_pocket_summaries — dijumlah di database.
 *
 * Jangan menjumlah baris savings_transactions di aplikasi: PostgREST memotong
 * hasil di max_rows (1000), sehingga keluarga dengan riwayat panjang mendapat
 * saldo/bunga/dana tertahan yang salah tanpa error.
 */
type PocketSummaryRow = {
  pocket_id: string;
  balance: number;
  reserved: number;
  interest_accrued: number;
  latest_deposit_locked_until: string | null;
  has_active_deposit_lock: boolean;
};

const EMPTY_SUMMARY: Omit<PocketSummaryRow, "pocket_id"> = {
  balance: 0,
  reserved: 0,
  interest_accrued: 0,
  latest_deposit_locked_until: null,
  has_active_deposit_lock: false,
};

type RpcCapable = {
  rpc: (
    fn: string,
    args: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

async function fetchPocketSummaries(
  supabase: SavingsSupabaseClient,
  pocketIds: string[],
): Promise<Map<string, PocketSummaryRow>> {
  const { data, error } = await (supabase as unknown as RpcCapable).rpc(RPC.savingsPocketSummaries, {
    p_pocket_ids: pocketIds,
  });

  if (error) {
    console.error("savings_pocket_summaries:", error.message);
  }

  const result = new Map<string, PocketSummaryRow>();
  for (const row of (Array.isArray(data) ? data : []) as PocketSummaryRow[]) {
    result.set(row.pocket_id, row);
  }
  return result;
}

export async function enrichPockets(
  supabase: SavingsSupabaseClient,
  pockets: SavingsPocketRow[],
): Promise<SavingsPocketWithBalance[]> {
  if (pockets.length === 0) return [];

  const summaries = await fetchPocketSummaries(
    supabase,
    pockets.map((pocket) => pocket.id),
  );

  return pockets.map((pocket) => {
    const summary = summaries.get(pocket.id) ?? EMPTY_SUMMARY;
    const balance = summary.balance ?? 0;
    const lockedUntil = summary.latest_deposit_locked_until ?? null;

    // Mesin akrual berbunga atas SALDO kantong dan bersifat majemuk, jadi basis
    // proyeksi adalah saldo — bukan nominal setoran. Untuk deposito, bunga hanya
    // berjalan selama masih terkunci, jadi horizonnya sisa masa kunci.
    const termMonthsRemaining = monthsRemainingUntil(lockedUntil);
    const projectionMonths =
      pocket.pocket_type === "term"
        ? (termMonthsRemaining > 0
            ? termMonthsRemaining
            : Math.max(pocket.lock_months ?? 0, 0))
        : FLEXIBLE_PROJECTION_MONTHS;

    return {
      ...pocket,
      balance,
      reserved: summary.reserved ?? 0,
      is_locked: pocket.pocket_type === "term" && summary.has_active_deposit_lock === true,
      locked_until: lockedUntil,
      interest_accrued: summary.interest_accrued ?? 0,
      projected_interest: projectedInterestTotal(balance, pocket, { projectionMonths }),
      projected_interest_months: projectionMonths,
    };
  });
}
