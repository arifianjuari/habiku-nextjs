/**
 * Nama & kontrak RPC — dari `docs/database-architecture.md` §6
 * dan PRD React §10 (beberapa nama parameter disesuaikan versi migrasi).
 */

export const RPC = {
  approveTaskHistory: "approve_task_history",
  rejectTaskHistory: "reject_task_history",
  verifyChildProfilePin: "verify_child_profile_pin",
  giveIncidentalReward: "give_incidental_reward",
  markMissedTasksTick: "mark_missed_tasks_tick",
  profileFullDailyMissionStreak: "profile_full_daily_mission_streak",
  transferGoalHp: "transfer_goal_hp",
  awardDailyCheckinBonus: "award_daily_checkin_bonus",
  computeGoalCountdown: "compute_goal_countdown",
  computeFeaturedTask: "compute_featured_task",
  pickDailyTip: "pick_daily_tip",
  pickSiblingHighlight: "pick_sibling_highlight",
  thankBroadcastMessage: "thank_broadcast_message",
  getChildStickyMessage: "get_child_sticky_message",
  computeCheckInChain: "compute_check_in_chain",
  setChildParentStickyMessage: "set_child_parent_sticky_message",
  setFamilyBroadcastMessage: "set_family_broadcast_message",
  approveTaskRequest: "approve_task_request",
  rejectTaskRequest: "reject_task_request",
  submitTaskRequest: "submit_task_request",
  approveGoalRequest: "approve_goal_request",
  createChildProfile: "create_child_profile",
  updateChildProfile: "update_child_profile",
  setChildProfileAvatarPath: "set_child_profile_avatar_path",
  archiveChildProfile: "archive_child_profile",
  restoreChildProfile: "restore_child_profile",
  reorderChildProfiles: "reorder_child_profiles",
  createFamilyInvite: "create_family_invite",
  acceptFamilyInvite: "accept_family_invite",
  createSavingsPocket: "create_savings_pocket",
  createSavingsPocketV3: "create_savings_pocket_v3",
  updateSavingsPocketV3: "update_savings_pocket_v3",
  deleteSavingsPocket: "delete_savings_pocket",
  depositToSavings: "deposit_to_savings",
  saveGoalHpToSavings: "save_goal_hp_to_savings",
  requestGoalRewardRedeem: "request_goal_reward_redeem",
  approveGoalRewardRedeem: "approve_goal_reward_redeem",
  rejectGoalRewardRedeem: "reject_goal_reward_redeem",
  accrueSavingsInterest: "accrue_savings_interest",
  requestSavingsWithdraw: "request_savings_withdraw",
  approveSavingsWithdraw: "approve_savings_withdraw",
  rejectSavingsWithdraw: "reject_savings_withdraw",
  computeWalletBalance: "compute_wallet_balance",
  computeWalletAvailable: "compute_wallet_available",
  energySummaryByProfile: "energy_summary_by_profile",
  recordParentPurchase: "record_parent_purchase",
  cancelTermDeposit: "cancel_term_deposit",
  moveEnergy: "move_energy",
  computeSavableGoalEnergy: "compute_savable_goal_energy",
  computeSavingsPocketBalance: "compute_savings_pocket_balance",
  computeGoldBalance: "compute_gold_balance",
  updateGoldPrices: "update_gold_prices",
  requestGoldBuy: "request_gold_buy",
  requestGoldSell: "request_gold_sell",
  approveGoldTransaction: "approve_gold_transaction",
  rejectGoldTransaction: "reject_gold_transaction",
  computeGoldReservedSellMilli: "compute_gold_reserved_sell_milli",
  computeGoldPendingBuyEnergy: "compute_gold_pending_buy_energy",
  computeGoldAvailableMilli: "compute_gold_available_milli",
} as const;

export type RpcName = (typeof RPC)[keyof typeof RPC];

/** Argumen umum — perlu diselaraskan setelah `supabase gen types` */
export type ApproveTaskHistoryArgs = {
  p_task_history_id: string;
  p_goal_id?: string | null;
};

export type RejectTaskHistoryArgs = {
  p_task_history_id: string;
  p_reason: string;
};

export type VerifyChildPinArgs = {
  p_profile_id: string;
  p_pin: string;
};
