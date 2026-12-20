import type { ChildProfile } from "@/types/database";
import type { SavingsPocketType } from "@/lib/database/enums";
import type { ChildGoldSavingsData, ParentGoldSavingsData } from "@/lib/gold/types";

export type SavingsPocketRow = {
  id: string;
  profile_id: string;
  name: string;
  emoji: string;
  accent_color: string;
  target_amount: number | null;
  is_active: boolean;
  created_at: string;
  pocket_type: SavingsPocketType;
  /** Bunga per tahun dalam basis poin (100 = 1%/tahun). */
  annual_interest_bps: number;
  interest_carry_milli: number;
  interest_accrued_through: string | null;
  lock_months: number | null;
  lock_bonus_coefficient: number;
  default_for_goal_save: boolean;
};

export type SavingsPocketWithBalance = SavingsPocketRow & {
  balance: number;
  reserved: number;
  is_locked: boolean;
  locked_until: string | null;
  interest_accrued: number;
  projected_interest: number;
  /** Bulan horizon untuk projected_interest (label UI). */
  projected_interest_months: number;
};

export type SavingsWithdrawPending = {
  id: string;
  pocket_id: string;
  profile_id: string;
  amount: number;
  note: string | null;
  created_at: string;
  pocket_name: string;
  pocket_emoji: string;
  child_name: string;
};

export type GoalClaimPending = {
  id: string;
  goal_id: string;
  profile_id: string;
  goal_title: string;
  amount: number;
  child_name: string;
  created_at: string;
};

export type ParentSavingsData = {
  children: ChildProfile[];
  pocketsByProfile: Record<string, SavingsPocketWithBalance[]>;
  /** Energi di target aktif yang bisa ditabung (bukan total point_ledger). */
  savableByProfile: Record<string, number>;
  pendingWithdrawals: SavingsWithdrawPending[];
  pendingGoalClaims: GoalClaimPending[];
  savingsEnabled: boolean;
  goalSaveEnabled: boolean;
  savingsInterestEnabled: boolean;
  /** Batas bunga keluarga per tahun (basis poin). */
  maxAnnualInterestBps: number;
  gold: ParentGoldSavingsData;
};

export type ChildSavingsData = {
  pockets: SavingsPocketWithBalance[];
  /** Energi di target aktif yang bisa ditabung ke kantong. */
  savableBalance: number;
  /** Saldo dompet (point_ledger); RPC deposit juga memvalidasi ini. */
  walletBalance: number;
  savingsEnabled: boolean;
  goalSaveEnabled: boolean;
  gold: ChildGoldSavingsData;
  /** Barang yang dibelikan ortu dari energi anak, terbaru dulu. */
  purchases: ChildPurchase[];
};

export type ChildPurchase = {
  id: string;
  title: string;
  note: string | null;
  amount: number;
  /** null = dibayar dari dompet. */
  pocket_name: string | null;
  created_at: string;
};
