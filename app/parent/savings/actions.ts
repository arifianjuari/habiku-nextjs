"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionContext } from "@/lib/auth/get-session-context";
import { RPC } from "@/lib/database/rpc";
import { fetchMarketGoldQuote } from "@/lib/gold/fetch-market-quote";
import { applyGoldMarketPrice } from "@/lib/gold/apply-market-price";

function mapRpcError(message: string): string {
  if (message.includes("insufficient_goal_energy")) {
    return "Energi di target aktif tidak cukup.";
  }
  if (message.includes("insufficient_wallet")) {
    return "Energi di dompet tidak cukup.";
  }
  if (message.includes("insufficient_pocket")) {
    return "Saldo kantong tidak cukup.";
  }
  if (message.includes("no_active_goals_for_withdraw")) {
    return "Anak belum punya target aktif. Buat target dulu agar energi hasil tarik atau jual emas punya tempat.";
  }
  if (message.includes("insufficient_goal_capacity")) {
    return "Target aktif tidak punya ruang untuk energi ini.";
  }
  if (message.includes("savings_disabled")) {
    return "Fitur tabungan dinonaktifkan di pengaturan keluarga.";
  }
  if (message.includes("interest_rate_too_high")) {
    return "Bunga melebihi batas bunga keluarga per tahun (atur di Pengaturan → Keterlibatan).";
  }
  if (message.includes("lock_months_required")) {
    return "Deposito membutuhkan durasi kunci (bulan).";
  }
  if (message.includes("term_pocket_full")) {
    return "Kantong deposito ini sudah berisi setoran.";
  }
  if (message.includes("pocket_locked")) {
    return "Kantong masih terkunci; penarikan belum bisa diajukan.";
  }
  if (message.includes("pocket_not_found")) {
    return "Kantong tabungan tidak ditemukan.";
  }
  if (message.includes("name_required")) {
    return "Nama kantong wajib diisi.";
  }
  if (message.includes("pocket_not_empty")) {
    return "Kantong masih berisi saldo. Tarik dulu semua energi sebelum menghapus.";
  }
  if (message.includes("pending_withdrawals")) {
    return "Masih ada permintaan penarikan yang menunggu persetujuan.";
  }
  if (message.includes("goal_not_ready")) {
    return "Target ini sudah tidak bisa diklaim — energinya sudah ditabung atau diklaim. Tolak permintaan ini.";
  }
  if (message.includes("invalid_gold_spread")) {
    return "Harga beli harus lebih rendah dari harga jual.";
  }
  if (message.includes("price_required")) {
    return "Harga emas wajib diisi (minimal 1 energi).";
  }
  if (message.includes("gold_savings_disabled")) {
    return "Tabung Emas dinonaktifkan di pengaturan keluarga.";
  }
  if (message.includes("insufficient_gold")) {
    return "Saldo emas tidak cukup.";
  }
  if (message.includes("quantity_required")) {
    return "Jumlah emas minimal 0,001 gram.";
  }
  if (message.includes("invalid_transaction")) {
    return "Transaksi tidak valid atau sudah diproses.";
  }
  return message || "Terjadi kesalahan.";
}

export async function createSavingsPocketAction(formData: FormData) {
  const context = await getSessionContext();
  if (!context) return { error: "Sesi tidak valid." };

  const profileId = String(formData.get("profileId") ?? "");
  const name = String(formData.get("name") ?? "");
  const emoji = String(formData.get("emoji") ?? "🐷");
  const accentColor = String(formData.get("accentColor") ?? "#8B5CF6");
  const targetRaw = String(formData.get("targetAmount") ?? "");
  const targetAmount = targetRaw ? Number(targetRaw) : null;
  const pocketType = String(formData.get("pocketType") ?? "flexible");
  const annualInterestBps = Number(formData.get("annualInterestBps") ?? 0);
  const lockMonthsRaw = String(formData.get("lockMonths") ?? "");
  const lockMonths = lockMonthsRaw ? Number(lockMonthsRaw) : null;
  const defaultForGoalSave = formData.get("defaultForGoalSave") === "on";

  const supabase = await createClient();
  const { data, error } = await (supabase as unknown as {
    rpc: (
      n: string,
      a: Record<string, unknown>,
    ) => Promise<{ data: string | null; error: { message: string } | null }>;
  }).rpc(RPC.createSavingsPocketV3, {
    p_profile_id: profileId,
    p_name: name,
    p_pocket_type: pocketType,
    p_emoji: emoji,
    p_accent_color: accentColor,
    p_target_amount: targetAmount,
    p_annual_interest_bps: annualInterestBps,
    p_lock_months: lockMonths,
    p_default_for_goal_save: defaultForGoalSave,
  });

  if (error) return { error: mapRpcError(error.message) };

  revalidatePath("/parent/savings");
  return { ok: true as const, pocketId: data };
}

export async function updateSavingsPocketAction(formData: FormData) {
  const context = await getSessionContext();
  if (!context) return { error: "Sesi tidak valid." };

  const pocketId = String(formData.get("pocketId") ?? "");
  const name = String(formData.get("name") ?? "");
  const emoji = String(formData.get("emoji") ?? "🐷");
  const accentColor = String(formData.get("accentColor") ?? "#8B5CF6");
  const targetRaw = String(formData.get("targetAmount") ?? "");
  const targetAmount = targetRaw ? Number(targetRaw) : null;
  const pocketType = String(formData.get("pocketType") ?? "flexible");
  const annualInterestBps = Number(formData.get("annualInterestBps") ?? 0);
  const lockMonthsRaw = String(formData.get("lockMonths") ?? "");
  const lockMonths = lockMonthsRaw ? Number(lockMonthsRaw) : null;
  const defaultForGoalSave = formData.get("defaultForGoalSave") === "on";

  const supabase = await createClient();
  const { error } = await (supabase as unknown as {
    rpc: (
      n: string,
      a: Record<string, unknown>,
    ) => Promise<{ error: { message: string } | null }>;
  }).rpc(RPC.updateSavingsPocketV3, {
    p_pocket_id: pocketId,
    p_name: name,
    p_pocket_type: pocketType,
    p_emoji: emoji,
    p_accent_color: accentColor,
    p_target_amount: targetAmount,
    p_annual_interest_bps: annualInterestBps,
    p_lock_months: lockMonths,
    p_default_for_goal_save: defaultForGoalSave,
  });

  if (error) return { error: mapRpcError(error.message) };

  revalidatePath("/parent/savings");
  return { ok: true as const };
}

export async function deleteSavingsPocketAction(pocketId: string) {
  const context = await getSessionContext();
  if (!context) return { error: "Sesi tidak valid." };

  const supabase = await createClient();
  const { error } = await (supabase as unknown as {
    rpc: (n: string, a: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
  }).rpc(RPC.deleteSavingsPocket, { p_pocket_id: pocketId });

  if (error) return { error: mapRpcError(error.message) };

  revalidatePath("/parent/savings");
  return { ok: true as const };
}

export async function approveSavingsWithdrawAction(transactionId: string) {
  const context = await getSessionContext();
  if (!context) return { error: "Sesi tidak valid." };

  const supabase = await createClient();
  const { error } = await (supabase as unknown as {
    rpc: (n: string, a: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
  }).rpc(RPC.approveSavingsWithdraw, { p_transaction_id: transactionId });

  if (error) return { error: mapRpcError(error.message) };

  revalidatePath("/parent/savings");
  revalidatePath("/parent/ledger");
  return { ok: true as const };
}

export async function rejectSavingsWithdrawAction(
  transactionId: string,
  reason: string,
) {
  const context = await getSessionContext();
  if (!context) return { error: "Sesi tidak valid." };

  const supabase = await createClient();
  const { error } = await (supabase as unknown as {
    rpc: (n: string, a: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
  }).rpc(RPC.rejectSavingsWithdraw, {
    p_transaction_id: transactionId,
    p_reason: reason,
  });

  if (error) return { error: mapRpcError(error.message) };

  revalidatePath("/parent/savings");
  return { ok: true as const };
}

export async function approveGoalClaimAction(requestId: string) {
  const context = await getSessionContext();
  if (!context) return { error: "Sesi tidak valid." };

  const supabase = await createClient();
  const { error } = await (supabase as unknown as {
    rpc: (n: string, a: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
  }).rpc(RPC.approveGoalRewardRedeem, { p_request_id: requestId });

  if (error) return { error: mapRpcError(error.message) };

  revalidatePath("/parent/savings");
  return { ok: true as const };
}

export async function rejectGoalClaimAction(requestId: string, reason: string) {
  const context = await getSessionContext();
  if (!context) return { error: "Sesi tidak valid." };

  const supabase = await createClient();
  const { error } = await (supabase as unknown as {
    rpc: (n: string, a: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
  }).rpc(RPC.rejectGoalRewardRedeem, {
    p_request_id: requestId,
    p_reason: reason,
  });

  if (error) return { error: mapRpcError(error.message) };

  revalidatePath("/parent/savings");
  return { ok: true as const };
}

/**
 * Ambil harga emas dunia terbaru dan terapkan ke keluarga ini dengan kurs keluarga.
 * Konsep v2 · K7: tidak ada harga manual; ortu hanya bisa memperbarui dari pasar.
 */
export async function refreshGoldMarketPriceAction() {
  const context = await getSessionContext();
  if (!context) return { error: "Sesi tidak valid." };

  const role = context.account.role;
  if (role !== "primary_parent" && role !== "secondary_parent") {
    return { error: "Hanya orang tua yang bisa memperbarui harga emas." };
  }

  let quote;
  try {
    quote = await fetchMarketGoldQuote();
  } catch {
    return { error: "Harga pasar sedang tidak tersedia. Harga tersimpan tidak diubah." };
  }

  const supabase = await createClient();
  const result = await applyGoldMarketPrice(supabase, {
    familyIds: [context.family.id],
    idrPerGram: quote.idrPerGram,
    quotedAt: quote.quotedAt,
  });
  if (!result.ok) {
    return { error: "Gagal menyimpan harga pasar. Coba lagi." };
  }

  revalidatePath("/parent/savings");
  revalidatePath("/child/savings");
  return { ok: true as const, idrPerGram: quote.idrPerGram };
}

export async function approveGoldTransactionAction(transactionId: string) {
  const context = await getSessionContext();
  if (!context) return { error: "Sesi tidak valid." };

  const supabase = await createClient();
  const { error } = await (supabase as unknown as {
    rpc: (n: string, a: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
  }).rpc(RPC.approveGoldTransaction, { p_transaction_id: transactionId });

  if (error) return { error: mapRpcError(error.message) };

  revalidatePath("/parent/savings");
  revalidatePath("/parent/ledger");
  revalidatePath("/child/savings");
  revalidatePath("/child/home");
  return { ok: true as const };
}

export async function rejectGoldTransactionAction(transactionId: string, reason: string) {
  const context = await getSessionContext();
  if (!context) return { error: "Sesi tidak valid." };

  const supabase = await createClient();
  const { error } = await (supabase as unknown as {
    rpc: (n: string, a: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
  }).rpc(RPC.rejectGoldTransaction, {
    p_transaction_id: transactionId,
    p_reason: reason,
  });

  if (error) return { error: mapRpcError(error.message) };

  revalidatePath("/parent/savings");
  revalidatePath("/child/savings");
  return { ok: true as const };
}

function mapPurchaseError(message: string): string {
  if (message.includes("pocket_locked")) {
    return "Deposito masih terkunci; pilih kantong lain atau dompet.";
  }
  if (message.includes("insufficient_pocket")) return "Saldo kantong tidak cukup.";
  if (message.includes("insufficient_wallet")) return "Energi di dompet tidak cukup.";
  if (message.includes("title_required")) return "Isi nama barang yang dibelikan.";
  if (message.includes("amount_required")) return "Isi jumlah energi minimal 1.";
  if (message.includes("pocket_not_found")) return "Kantong tidak ditemukan.";
  if (message.includes("forbidden")) return "Hanya orang tua di keluarga ini yang bisa mencatat.";
  return "Pembelian gagal dicatat. Coba lagi.";
}

/**
 * Ortu mencatat barang yang dibelikan untuk anak, dibayar dari satu kantong
 * tabungan (`pocketId`) atau dari dompet (`pocketId` null). Langsung tercatat;
 * anak mendapat notifikasi.
 */
export async function recordParentPurchaseAction(input: {
  profileId: string;
  title: string;
  amount: number;
  pocketId: string | null;
  note?: string;
}) {
  const context = await getSessionContext();
  if (!context) return { error: "Sesi tidak valid." };

  const title = input.title.trim();
  if (!input.profileId) return { error: "Pilih anak dulu." };
  if (!title) return { error: "Isi nama barang yang dibelikan." };
  if (!Number.isInteger(input.amount) || input.amount < 1) {
    return { error: "Isi jumlah energi minimal 1." };
  }

  const supabase = await createClient();
  const { error } = await (supabase as unknown as {
    rpc: (n: string, a: Record<string, unknown>) => Promise<{ error: { message: string } | null }>;
  }).rpc(RPC.recordParentPurchase, {
    p_profile_id: input.profileId,
    p_title: title,
    p_amount: input.amount,
    p_pocket_id: input.pocketId,
    p_note: input.note?.trim() || null,
  });

  if (error) {
    console.error("record_parent_purchase:", error.message);
    return { error: mapPurchaseError(error.message) };
  }

  revalidatePath("/parent/savings");
  revalidatePath("/parent/ledger");
  revalidatePath("/parent");
  return { ok: true as const };
}

/**
 * Ortu membatalkan deposito yang masih terkunci. Seluruh saldo kantong (pokok +
 * bunga yang sudah masuk) kembali ke dompet; bunga bulan berjalan hangus.
 */
export async function cancelTermDepositAction(pocketId: string, reason?: string) {
  const context = await getSessionContext();
  if (!context) return { error: "Sesi tidak valid." };

  const supabase = await createClient();
  const { data, error } = await (supabase as unknown as {
    rpc: (
      n: string,
      a: Record<string, unknown>,
    ) => Promise<{ data: unknown; error: { message: string } | null }>;
  }).rpc(RPC.cancelTermDeposit, {
    p_pocket_id: pocketId,
    p_reason: reason?.trim() || null,
  });

  if (error) {
    console.error("cancel_term_deposit:", error.message);
    if (error.message.includes("pocket_not_locked")) {
      return { error: "Deposito ini sudah tidak terkunci; anak bisa menariknya sendiri." };
    }
    if (error.message.includes("pocket_empty")) return { error: "Deposito ini kosong." };
    if (error.message.includes("forbidden")) {
      return { error: "Hanya orang tua di keluarga ini yang bisa membatalkan deposito." };
    }
    return { error: "Deposito gagal dibatalkan. Coba lagi." };
  }

  revalidatePath("/parent/savings");
  revalidatePath("/parent/ledger");
  revalidatePath("/parent");
  return { ok: true as const, amount: typeof data === "number" ? data : 0 };
}
