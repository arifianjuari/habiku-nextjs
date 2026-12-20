import { RPC } from "@/lib/database/rpc";

/**
 * Ringkasan energi per anak, dijumlah di database (RPC energy_summary_by_profile).
 *
 * Jangan menjumlah baris point_ledger di aplikasi: PostgREST memotong hasil di
 * max_rows (1000), sehingga keluarga dengan riwayat panjang mendapat angka salah.
 */
export type EnergySummary = {
  /** Saldo dompet: baris ledger tanpa goal_id. */
  wallet: number;
  /** Dompet + kantong target (tanpa tabungan/emas, yang punya sub-ledger sendiri). */
  total: number;
  /** Total energi dari misi (type = earn). */
  earn: number;
};

export const EMPTY_ENERGY_SUMMARY: EnergySummary = { wallet: 0, total: 0, earn: 0 };

type RpcCapable = {
  rpc: (
    fn: string,
    args: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

type SummaryRow = {
  profile_id: string;
  wallet_balance: number;
  total_energy: number;
  earn_total: number;
};

export async function fetchEnergySummaryByProfile(
  supabase: unknown,
  profileIds: string[],
): Promise<Map<string, EnergySummary>> {
  const result = new Map<string, EnergySummary>();
  if (profileIds.length === 0) return result;

  const { data, error } = await (supabase as RpcCapable).rpc(RPC.energySummaryByProfile, {
    p_profile_ids: profileIds,
  });

  if (error) {
    console.error("energy_summary_by_profile:", error.message);
  }

  for (const row of (Array.isArray(data) ? data : []) as SummaryRow[]) {
    result.set(row.profile_id, {
      wallet: row.wallet_balance ?? 0,
      total: row.total_energy ?? 0,
      earn: row.earn_total ?? 0,
    });
  }

  return result;
}
