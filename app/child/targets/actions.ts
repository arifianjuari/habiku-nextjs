"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { RPC } from "@/lib/database/rpc";

function mapRpcError(message: string): string {
  if (message.includes("goal_not_ready")) {
    return "Target belum siap untuk diklaim.";
  }
  if (message.includes("claim_already_pending")) {
    return "Permintaan cair hadiah sudah menunggu persetujuan.";
  }
  if (message.includes("pocket_not_found")) {
    return "Belum ada kantong tabungan. Minta Papa/Mama membuatnya dulu.";
  }
  if (message.includes("term_pocket_full")) {
    return "Kantong deposito sudah penuh. Pilih kantong lain.";
  }
  if (message.includes("goal_save_disabled")) {
    return "Opsi menabung dari target dinonaktifkan.";
  }
  if (message.includes("insufficient_wallet")) {
    return "Energi di dompet tidak cukup.";
  }
  if (message.includes("insufficient_goal_balance")) {
    return "Energi di target tidak cukup.";
  }
  if (message.includes("destination_full") || message.includes("invalid_to_goal")) {
    return "Target sudah penuh atau tidak aktif.";
  }
  if (message.includes("claim_pending")) {
    return "Hadiah target ini sedang menunggu Papa/Mama. Energinya belum bisa dipindah.";
  }
  if (message.includes("amount_required")) {
    return "Jumlah energi minimal 1.";
  }
  return message || "Terjadi kesalahan.";
}

export async function requestGoalRewardRedeemAction(goalId: string) {
  const supabase = await createClient();
  const { data, error } = await (supabase as unknown as {
    rpc: (
      n: string,
      a: Record<string, unknown>,
    ) => Promise<{ data: string | null; error: { message: string } | null }>;
  }).rpc(RPC.requestGoalRewardRedeem, { p_goal_id: goalId });

  if (error) return { error: mapRpcError(error.message) };

  revalidatePath("/child/targets");
  revalidatePath("/parent/savings");
  return { ok: true as const, requestId: data };
}

export async function saveGoalHpToSavingsAction(goalId: string, pocketId?: string) {
  const supabase = await createClient();
  const { data, error } = await (supabase as unknown as {
    rpc: (
      n: string,
      a: Record<string, unknown>,
    ) => Promise<{ data: string | null; error: { message: string } | null }>;
  }).rpc(RPC.saveGoalHpToSavings, {
    p_goal_id: goalId,
    p_pocket_id: pocketId ?? null,
  });

  if (error) return { error: mapRpcError(error.message) };

  revalidatePath("/child/targets");
  revalidatePath("/child/savings");
  revalidatePath("/parent/savings");
  return { ok: true as const, transactionId: data };
}

/**
 * Konsep v2 · K3: anak memindahkan energi antara dompet dan kantong target.
 * `fromGoalId`/`toGoalId` null berarti dompet.
 */
export async function moveEnergyAction(
  profileId: string,
  fromGoalId: string | null,
  toGoalId: string | null,
  amount: number,
) {
  if (!profileId) return { error: "Profil anak tidak ditemukan." };
  if (!Number.isInteger(amount) || amount < 1) return { error: "Jumlah energi minimal 1." };
  if (fromGoalId === toGoalId) return { error: "Asal dan tujuan harus berbeda." };

  const supabase = await createClient();
  const { error } = await (supabase as unknown as {
    rpc: (
      n: string,
      a: Record<string, unknown>,
    ) => Promise<{ data: string | null; error: { message: string } | null }>;
  }).rpc(RPC.moveEnergy, {
    p_profile_id: profileId,
    p_from_goal_id: fromGoalId,
    p_to_goal_id: toGoalId,
    p_amount: amount,
  });

  if (error) return { error: mapRpcError(error.message) };

  revalidatePath("/child/targets");
  revalidatePath("/child/home");
  revalidatePath("/parent/targets");
  return { ok: true as const };
}
