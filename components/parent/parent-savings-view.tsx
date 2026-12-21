"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import { PaActionBar } from "@/components/parent/ui/pa-action-bar";
import { toast } from "sonner";
import Link from "next/link";
import {
  PiggyBank,
  Plus,
  Check,
  X,
  BookOpen,
  Settings2,
  Lock,
  Trash2,
  LockOpen,
  ShoppingBag,
  ChevronRight,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import type { ParentSavingsData, SavingsPocketWithBalance } from "@/lib/savings/types";
import type { GoldTradePending } from "@/lib/gold/types";
import { formatGoldQuantity } from "@/lib/gold/units";
import { ChildTabSelector } from "@/components/parent/child-tab-selector";
import { SavingsPocketEmojiPicker } from "@/components/parent/savings-pocket-emoji-picker";
import {
  DEFAULT_SAVINGS_POCKET_EMOJI,
  resolveSavingsPocketEmoji,
  type SavingsPocketEmoji,
} from "@/lib/savings/pocket-emoji";
import { CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createSavingsPocketAction,
  updateSavingsPocketAction,
  deleteSavingsPocketAction,
  approveSavingsWithdrawAction,
  rejectSavingsWithdrawAction,
  approveGoalClaimAction,
  rejectGoalClaimAction,
  approveGoldTransactionAction,
  rejectGoldTransactionAction,
  cancelTermDepositAction,
} from "@/app/parent/savings/actions";
import { DynamicParentGoldSavingsSection } from "@/components/parent/parent-dynamic-views";
import { ParentPurchaseDialog } from "@/components/parent/parent-purchase-dialog";
import { parentQueryKeys } from "@/lib/parent/query-keys";
import {
  bpsToPercentInputValue,
  effectiveAnnualBps,
  formatInterestBps,
  interestProjectionLabel,
  parseInterestPercentInput,
  sanitizeInterestPercentInput,
  SUGGESTED_FLEXIBLE_ANNUAL_BPS,
  SUGGESTED_TERM_ANNUAL_BPS,
} from "@/lib/savings/interest";
import { cn } from "@/lib/utils";
import { formatEnergy } from "@/lib/energy/format-energy";
import { PaEmpty, PaList, PaSection, PaStatGrid } from "@/components/parent/ui/pa-ui";

type ParentSavingsViewProps = ParentSavingsData;

type ApprovalActionsProps = {
  disabled: boolean;
  onApprove: () => void;
  onReject: () => void;
};

function ApprovalActions({ disabled, onApprove, onReject }: ApprovalActionsProps) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        disabled={disabled}
        onClick={onReject}
        aria-label="Tolak"
        title="Tolak"
        className="flex size-11 items-center justify-center rounded-lg border border-border text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
      >
        <X className="size-4" aria-hidden />
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onApprove}
        className="inline-flex min-h-11 items-center gap-1 rounded-lg bg-primary px-3 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
      >
        <Check className="size-4" aria-hidden />
        Setujui
      </button>
    </div>
  );
}

function SavingsPocketCard({
  pocket,
  onEdit,
  onDelete,
  canDelete,
  onCancelLock,
}: {
  pocket: SavingsPocketWithBalance;
  onEdit: () => void;
  onDelete: () => void;
  canDelete: boolean;
  /** Ortu membatalkan deposito yang masih terkunci. */
  onCancelLock: () => void;
}) {
  const progress =
    pocket.target_amount && pocket.target_amount > 0
      ? Math.min(100, Math.round((pocket.balance / pocket.target_amount) * 100))
      : null;
  const effectiveBps = effectiveAnnualBps(pocket);

  const metaParts: string[] = [pocket.pocket_type === "term" ? "Deposito" : "Akumulatif"];
  if (pocket.default_for_goal_save) metaParts.push("Default");
  if (effectiveBps > 0) {
    let interest = `Bunga ${formatInterestBps(effectiveBps)}/thn`;
    if (pocket.projected_interest > 0) {
      interest += ` (+${formatEnergy(pocket.projected_interest)} ⚡ ${interestProjectionLabel(pocket.projected_interest_months)})`;
    }
    metaParts.push(interest);
  } else {
    metaParts.push("Tanpa bunga");
  }
  if (pocket.is_locked && pocket.locked_until) {
    metaParts.push(
      `Terkunci s.d. ${new Date(pocket.locked_until).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
      })}`,
    );
  }
  if (pocket.reserved > 0) metaParts.push(`${formatEnergy(pocket.reserved)} ⚡ menunggu`);

  return (
    <li className="flex items-start gap-1 pr-1">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Ubah kantong ${pocket.name}`}
        className="flex min-h-14 min-w-0 flex-1 items-start gap-2.5 py-2.5 pl-3 text-left transition-colors hover:bg-muted/50"
      >
        <span className="mt-px shrink-0 text-base leading-5" aria-hidden>
          {pocket.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="flex min-w-0 items-center gap-1 text-sm font-medium text-foreground">
              <span className="truncate">{pocket.name}</span>
              {pocket.is_locked ? (
                <Lock className="size-3 shrink-0 text-muted-foreground" aria-label="Terkunci" />
              ) : null}
            </p>
            <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
              {formatEnergy(pocket.balance)} ⚡
            </span>
          </div>
          <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
            {metaParts.join(" · ")}
          </p>
          {progress !== null ? (
            <div className="mt-1.5 flex items-center gap-2">
              <div
                className="h-1 flex-1 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Progres kantong ${pocket.name}`}
              >
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                {progress}% dari {formatEnergy(pocket.target_amount ?? 0)}
              </span>
            </div>
          ) : null}
        </div>
      </button>
      {pocket.is_locked && pocket.balance > 0 ? (
        <button
          type="button"
          onClick={onCancelLock}
          aria-label={`Batalkan deposito ${pocket.name}`}
          title="Batalkan deposito"
          className="mt-1 flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
        >
          <LockOpen className="size-4" aria-hidden />
        </button>
      ) : null}
      {canDelete ? (
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Hapus kantong ${pocket.name}`}
          title="Hapus kantong"
          className="mt-1 flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground/70 transition-colors hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      ) : null}
    </li>
  );
}

export function ParentSavingsView({
  children,
  pocketsByProfile: initialPocketsByProfile,
  savableByProfile,
  pendingWithdrawals,
  pendingGoalClaims,
  savingsEnabled,
  savingsInterestEnabled,
  maxAnnualInterestBps,
  gold,
}: ParentSavingsViewProps) {
  const queryClient = useQueryClient();
  const [activeChildId, setActiveChildId] = useState(children[0]?.id ?? "");
  const [pocketsByProfile, setPocketsByProfile] = useState(initialPocketsByProfile);
  // Aksi cepat Beranda membuka dialog lewat /parent/savings?belanja=1.
  // View ini baru dirender di klien setelah data dimuat, jadi URL bisa dibaca langsung.
  const [purchaseOpen, setPurchaseOpen] = useState(
    () =>
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("belanja") === "1",
  );
  const [isPending, startTransition] = useTransition();
  const [pendingActionId, setPendingActionId] = useState<string | null>(null);
  const [withdrawals, setWithdrawals] = useState(pendingWithdrawals);
  const [claims, setClaims] = useState(pendingGoalClaims);
  const [goldTrades, setGoldTrades] = useState<GoldTradePending[]>(gold.pendingTrades);
  const [rejectWithdrawId, setRejectWithdrawId] = useState<string | null>(null);
  const [rejectClaimId, setRejectClaimId] = useState<string | null>(null);
  const [rejectGoldTradeId, setRejectGoldTradeId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [createPocketOpen, setCreatePocketOpen] = useState(false);
  const [pocketType, setPocketType] = useState<"flexible" | "term">("flexible");
  const [editingPocket, setEditingPocket] = useState<SavingsPocketWithBalance | null>(null);
  const [cancelLockTarget, setCancelLockTarget] = useState<SavingsPocketWithBalance | null>(null);
  const [cancelLockReason, setCancelLockReason] = useState("");
  const [deletePocketTarget, setDeletePocketTarget] = useState<SavingsPocketWithBalance | null>(
    null,
  );
  const [editPocketType, setEditPocketType] = useState<"flexible" | "term">("flexible");
  const [createInterestPct, setCreateInterestPct] = useState("");
  const [editInterestPct, setEditInterestPct] = useState("");
  const [createPocketEmoji, setCreatePocketEmoji] = useState<SavingsPocketEmoji>(
    DEFAULT_SAVINGS_POCKET_EMOJI,
  );
  const [editPocketEmoji, setEditPocketEmoji] = useState<SavingsPocketEmoji>(
    DEFAULT_SAVINGS_POCKET_EMOJI,
  );

  useEffect(() => {
    if (createPocketOpen && savingsInterestEnabled && createInterestPct === "") {
      const suggested =
        pocketType === "term" ? SUGGESTED_TERM_ANNUAL_BPS : SUGGESTED_FLEXIBLE_ANNUAL_BPS;
      setCreateInterestPct(bpsToPercentInputValue(Math.min(suggested, maxAnnualInterestBps)));
    }
  }, [createPocketOpen, savingsInterestEnabled, maxAnnualInterestBps, createInterestPct, pocketType]);

  // Bersihkan ?belanja=1 agar dialog tidak terbuka lagi saat halaman dimuat ulang.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("belanja") !== "1") return;
    params.delete("belanja");
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  }, []);

  useEffect(() => {
    setPocketsByProfile(initialPocketsByProfile);
    setWithdrawals(pendingWithdrawals);
    setClaims(pendingGoalClaims);
    setGoldTrades(gold.pendingTrades);
  }, [initialPocketsByProfile, pendingWithdrawals, pendingGoalClaims, gold.pendingTrades]);

  const activeChild = children.find((c) => c.id === activeChildId);
  const pockets = pocketsByProfile[activeChildId] ?? [];
  const savable = savableByProfile[activeChildId] ?? 0;

  const handlePurchaseRecorded = (pocketId: string | null, amount: number) => {
    const profileId = activeChildId;
    if (pocketId) {
      setPocketsByProfile((prev) => ({
        ...prev,
        [profileId]: (prev[profileId] ?? []).map((pocket) =>
          pocket.id === pocketId ? { ...pocket, balance: pocket.balance - amount } : pocket,
        ),
      }));
    }
    // Saldo dompet dan kantong yang benar dimuat ulang dari server.
    void queryClient.invalidateQueries({ queryKey: parentQueryKeys.all });
  };
  const totalPocketBalance = pockets.reduce((sum, pocket) => sum + pocket.balance, 0);
  const pendingCount = claims.length + withdrawals.length + goldTrades.length;

  const canEditPocketStructure = (editingPocket?.balance ?? 0) === 0;
  const canCorrectInterest = (editingPocket?.balance ?? 0) > 0;

  // Deposito yang sudah terbuka boleh dihapus walau berisi: saldonya kembali ke dompet.
  // Kantong berisi boleh dihapus: sisa saldo kembali ke dompet anak (RPC delete_savings_pocket).
  // Ditahan bila deposito masih terkunci (batalkan dulu) atau ada penarikan menunggu.
  const canDeletePocket = (pocket: SavingsPocketWithBalance) =>
    pocket.reserved === 0 && !pocket.is_locked;
  const deleteBlockedReason = (pocket: SavingsPocketWithBalance): string | null => {
    if (pocket.is_locked) return "Deposito masih terkunci. Batalkan deposito dulu untuk bisa menghapus.";
    if (pocket.reserved > 0) return "Ada penarikan anak yang menunggu persetujuan. Selesaikan dulu sebelum menghapus.";
    return null;
  };

  const openEditPocket = (pocket: SavingsPocketWithBalance) => {
    setEditingPocket(pocket);
    setEditPocketType(pocket.pocket_type);
    setEditInterestPct(bpsToPercentInputValue(pocket.annual_interest_bps));
    setEditPocketEmoji(resolveSavingsPocketEmoji(pocket.emoji));
  };

  const handleUpdatePocket = (formData: FormData) => {
    if (!editingPocket) return;
    formData.set("pocketId", editingPocket.id);
    formData.set("pocketType", editPocketType);
    const parsedInterest = parseInterestPercentInput(editInterestPct, maxAnnualInterestBps);
    if (!parsedInterest.ok) {
      toast.error(parsedInterest.error);
      return;
    }
    formData.set("annualInterestBps", String(parsedInterest.bps));
    const pocketId = editingPocket.id;
    const nextName = String(formData.get("name") ?? editingPocket.name);
    const nextEmoji = String(formData.get("emoji") ?? editingPocket.emoji);
    const nextAccent = String(formData.get("accentColor") ?? editingPocket.accent_color);
    const targetRaw = String(formData.get("targetAmount") ?? "");
    const nextTarget = targetRaw ? Number(targetRaw) : null;
    const lockMonthsRaw = String(formData.get("lockMonths") ?? "");
    const nextLockMonths = lockMonthsRaw ? Number(lockMonthsRaw) : editingPocket.lock_months;
    const previousPockets = pocketsByProfile;

    setPocketsByProfile((prev) => ({
      ...prev,
      [editingPocket.profile_id]: (prev[editingPocket.profile_id] ?? []).map((pocket) =>
        pocket.id === pocketId
          ? {
              ...pocket,
              name: nextName,
              emoji: nextEmoji,
              accent_color: nextAccent,
              target_amount: nextTarget,
              pocket_type: canEditPocketStructure ? editPocketType : pocket.pocket_type,
              annual_interest_bps: parsedInterest.bps,
              lock_months:
                editPocketType === "term" ? nextLockMonths : pocket.lock_months,
              lock_bonus_coefficient: 1,
            }
          : pocket,
      ),
    }));

    startTransition(async () => {
      const res = await updateSavingsPocketAction(formData);
      if (res.error) {
        toast.error(res.error);
        setPocketsByProfile(previousPockets);
      } else {
        toast.success("Kantong tabungan diperbarui.");
        setEditingPocket(null);
      }
    });
  };

  const handleCancelLock = () => {
    if (!cancelLockTarget) return;
    const target = cancelLockTarget;
    const reason = cancelLockReason;
    const previousPockets = pocketsByProfile;

    setPocketsByProfile((prev) => ({
      ...prev,
      [target.profile_id]: (prev[target.profile_id] ?? []).map((pocket) =>
        pocket.id === target.id
          ? { ...pocket, balance: 0, is_locked: false, locked_until: null }
          : pocket,
      ),
    }));
    setCancelLockTarget(null);
    setCancelLockReason("");

    startTransition(async () => {
      const res = await cancelTermDepositAction(target.id, reason);
      if ("error" in res && res.error) {
        toast.error(res.error);
        setPocketsByProfile(previousPockets);
        return;
      }
      toast.success(
        `Deposito «${target.name}» dibatalkan. ${"amount" in res ? res.amount : target.balance} ⚡ kembali ke dompet.`,
      );
      void queryClient.invalidateQueries({ queryKey: parentQueryKeys.all });
    });
  };

  const handleDeletePocket = () => {
    if (!deletePocketTarget) return;
    const pocketId = deletePocketTarget.id;
    const profileId = deletePocketTarget.profile_id;
    const returnedToWallet = deletePocketTarget.balance;
    const previousPockets = pocketsByProfile;

    setPocketsByProfile((prev) => ({
      ...prev,
      [profileId]: (prev[profileId] ?? []).filter((pocket) => pocket.id !== pocketId),
    }));
    setDeletePocketTarget(null);
    if (editingPocket?.id === pocketId) setEditingPocket(null);

    startTransition(async () => {
      const res = await deleteSavingsPocketAction(pocketId);
      if (res.error) {
        toast.error(res.error);
        setPocketsByProfile(previousPockets);
      } else {
        toast.success(
          returnedToWallet > 0
            ? `Kantong dihapus. ${formatEnergy(returnedToWallet)} ⚡ kembali ke dompet.`
            : "Kantong tabungan dihapus.",
        );
        if (returnedToWallet > 0) {
          void queryClient.invalidateQueries({ queryKey: parentQueryKeys.all });
        }
      }
    });
  };

  const handleCreatePocket = (formData: FormData) => {
    formData.set("profileId", activeChildId);
    formData.set("pocketType", pocketType);
    const parsedInterest = parseInterestPercentInput(createInterestPct, maxAnnualInterestBps);
    if (!parsedInterest.ok) {
      toast.error(parsedInterest.error);
      return;
    }
    if (savingsInterestEnabled && parsedInterest.bps < 1) {
      const ok = window.confirm(
        "Bunga 0% — kantong ini tidak akan menerima akrual otomatis. Lanjutkan?",
      );
      if (!ok) return;
    }
    formData.set("annualInterestBps", String(parsedInterest.bps));
    const optimisticId = `optimistic-${Date.now()}`;
    const nextName = String(formData.get("name") ?? "");
    const nextEmoji = String(formData.get("emoji") ?? createPocketEmoji);
    const nextAccent = String(formData.get("accentColor") ?? "#8B5CF6");
    const targetRaw = String(formData.get("targetAmount") ?? "");
    const nextTarget = targetRaw ? Number(targetRaw) : null;
    const lockMonthsRaw = String(formData.get("lockMonths") ?? "");
    const lockMonths = lockMonthsRaw ? Number(lockMonthsRaw) : null;

    const optimisticPocket: SavingsPocketWithBalance = {
      id: optimisticId,
      profile_id: activeChildId,
      name: nextName,
      emoji: nextEmoji,
      accent_color: nextAccent,
      target_amount: nextTarget,
      is_active: true,
      created_at: new Date().toISOString(),
      pocket_type: pocketType,
      annual_interest_bps: parsedInterest.bps,
      interest_carry_milli: 0,
      interest_accrued_through: null,
      lock_months: lockMonths,
      lock_bonus_coefficient: 1,
      default_for_goal_save: formData.get("defaultForGoalSave") === "on",
      balance: 0,
      reserved: 0,
      is_locked: pocketType === "term",
      locked_until: null,
      interest_accrued: 0,
      projected_interest: 0,
      projected_interest_months: 0,
    };

    setPocketsByProfile((prev) => ({
      ...prev,
      [activeChildId]: [...(prev[activeChildId] ?? []), optimisticPocket],
    }));

    startTransition(async () => {
      const res = await createSavingsPocketAction(formData);
      if (res.error) {
        toast.error(res.error);
        setPocketsByProfile((prev) => ({
          ...prev,
          [activeChildId]: (prev[activeChildId] ?? []).filter((p) => p.id !== optimisticId),
        }));
      } else {
        toast.success("Kantong tabungan dibuat.");
        setCreatePocketOpen(false);
        setPocketType("flexible");
        setCreateInterestPct("");
        setCreatePocketEmoji(DEFAULT_SAVINGS_POCKET_EMOJI);
        if (res.pocketId) {
          setPocketsByProfile((prev) => ({
            ...prev,
            [activeChildId]: (prev[activeChildId] ?? []).map((pocket) =>
              pocket.id === optimisticId ? { ...pocket, id: res.pocketId! } : pocket,
            ),
          }));
        } else {
          setPocketsByProfile((prev) => ({
            ...prev,
            [activeChildId]: (prev[activeChildId] ?? []).filter((p) => p.id !== optimisticId),
          }));
        }
      }
    });
  };

  const handleApproveWithdraw = (txId: string) => {
    const previousWithdrawals = withdrawals;
    setWithdrawals((prev) => prev.filter((item) => item.id !== txId));
    setPendingActionId(txId);
    startTransition(async () => {
      const res = await approveSavingsWithdrawAction(txId);
      setPendingActionId(null);
      if (res.error) {
        toast.error(res.error);
        setWithdrawals(previousWithdrawals);
      } else {
        toast.success("Penarikan disetujui. Energi kembali ke dompet anak.");
      }
    });
  };

  const handleRejectWithdraw = () => {
    if (!rejectWithdrawId) return;
    const txId = rejectWithdrawId;
    const previousWithdrawals = withdrawals;
    setWithdrawals((prev) => prev.filter((item) => item.id !== txId));
    setRejectWithdrawId(null);
    setPendingActionId(txId);
    startTransition(async () => {
      const res = await rejectSavingsWithdrawAction(txId, rejectReason);
      setPendingActionId(null);
      if (res.error) {
        toast.error(res.error);
        setWithdrawals(previousWithdrawals);
      } else {
        toast.success("Penarikan ditolak.");
        setRejectReason("");
      }
    });
  };

  const handleApproveClaim = (requestId: string) => {
    const previousClaims = claims;
    setClaims((prev) => prev.filter((item) => item.id !== requestId));
    setPendingActionId(requestId);
    startTransition(async () => {
      const res = await approveGoalClaimAction(requestId);
      setPendingActionId(null);
      if (res.error) {
        toast.error(res.error);
        setClaims(previousClaims);
      } else {
        toast.success("Hadiah disetujui untuk dicairkan.");
      }
    });
  };

  const handleRejectClaim = () => {
    if (!rejectClaimId) return;
    const requestId = rejectClaimId;
    const previousClaims = claims;
    setClaims((prev) => prev.filter((item) => item.id !== requestId));
    setRejectClaimId(null);
    setPendingActionId(requestId);
    startTransition(async () => {
      const res = await rejectGoalClaimAction(requestId, rejectReason);
      setPendingActionId(null);
      if (res.error) {
        toast.error(res.error);
        setClaims(previousClaims);
      } else {
        toast.success("Permintaan hadiah ditolak.");
        setRejectReason("");
      }
    });
  };

  const handleApproveGoldTrade = (txId: string) => {
    const previousGoldTrades = goldTrades;
    setGoldTrades((prev) => prev.filter((item) => item.id !== txId));
    setPendingActionId(txId);
    startTransition(async () => {
      const res = await approveGoldTransactionAction(txId);
      setPendingActionId(null);
      if (res.error) {
        toast.error(res.error);
        setGoldTrades(previousGoldTrades);
      } else {
        toast.success("Transaksi emas disetujui.");
      }
    });
  };

  const handleRejectGoldTrade = () => {
    if (!rejectGoldTradeId) return;
    const txId = rejectGoldTradeId;
    const previousGoldTrades = goldTrades;
    setGoldTrades((prev) => prev.filter((item) => item.id !== txId));
    setRejectGoldTradeId(null);
    setPendingActionId(txId);
    startTransition(async () => {
      const res = await rejectGoldTransactionAction(txId, rejectReason);
      setPendingActionId(null);
      if (res.error) {
        toast.error(res.error);
        setGoldTrades(previousGoldTrades);
      } else {
        toast.success("Transaksi emas ditolak.");
        setRejectReason("");
      }
    });
  };

  const pendingApprovalsSection =
    pendingCount > 0 ? (
      <PaSection title="Perlu persetujuan" count={pendingCount}>
        <PaList>
          {claims.map((claim) => (
            <li key={claim.id} className="flex items-center gap-2 py-2 pl-3 pr-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {claim.child_name.split(" ")[0]} · {claim.goal_title}
                </p>
                <p className="text-xs text-muted-foreground">
                  Cairkan hadiah ·{" "}
                  <span className="tabular-nums">{formatEnergy(claim.amount)} ⚡</span>
                </p>
              </div>
              <ApprovalActions
                disabled={pendingActionId === claim.id}
                onApprove={() => handleApproveClaim(claim.id)}
                onReject={() => setRejectClaimId(claim.id)}
              />
            </li>
          ))}

          {withdrawals.map((withdrawal) => (
            <li key={withdrawal.id} className="flex items-center gap-2 py-2 pl-3 pr-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  <span aria-hidden>{withdrawal.pocket_emoji} </span>
                  {withdrawal.child_name.split(" ")[0]} · {withdrawal.pocket_name}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  Tarik <span className="tabular-nums">{formatEnergy(withdrawal.amount)} ⚡</span>
                  {withdrawal.note ? ` — ${withdrawal.note}` : ""}
                </p>
              </div>
              <ApprovalActions
                disabled={pendingActionId === withdrawal.id}
                onApprove={() => handleApproveWithdraw(withdrawal.id)}
                onReject={() => setRejectWithdrawId(withdrawal.id)}
              />
            </li>
          ))}

          {goldTrades.map((trade) => (
            <li key={trade.id} className="flex items-center gap-2 py-2 pl-3 pr-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {trade.child_name.split(" ")[0]} · {trade.kind === "buy" ? "Beli emas" : "Jual emas"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatGoldQuantity(trade.quantityMilli, gold.prices.unitLabel)} ·{" "}
                  <span className="tabular-nums">{formatEnergy(trade.energy_amount)} ⚡</span>
                </p>
              </div>
              <ApprovalActions
                disabled={pendingActionId === trade.id}
                onApprove={() => handleApproveGoldTrade(trade.id)}
                onReject={() => setRejectGoldTradeId(trade.id)}
              />
            </li>
          ))}
        </PaList>
      </PaSection>
    ) : null;

  const approvalRejectDialogs = (
    <>
      <Dialog open={!!rejectWithdrawId} onOpenChange={(o) => !o && setRejectWithdrawId(null)}>
        <DialogContent className="rounded-xl sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Tolak penarikan</DialogTitle>
            <DialogDescription className="text-xs">
              Beri alasan singkat agar anak mengerti (opsional).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="reject-withdraw-reason" className="text-xs font-semibold">
              Alasan
            </Label>
            <Input
              id="reject-withdraw-reason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Mis. nabung dulu sampai kunci habis"
              className="h-10"
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setRejectWithdrawId(null)} className="rounded-xl">
              Batal
            </Button>
            <Button
              variant="destructive"
              disabled={isPending}
              onClick={handleRejectWithdraw}
              className="rounded-xl"
            >
              Tolak penarikan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!rejectClaimId} onOpenChange={(o) => !o && setRejectClaimId(null)}>
        <DialogContent className="rounded-xl sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Tolak cair hadiah</DialogTitle>
            <DialogDescription className="text-xs text-pretty">
              Anak masih bisa memilih menabung energinya ke kantong.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="reject-claim-reason" className="text-xs font-semibold">
              Alasan
            </Label>
            <Input
              id="reject-claim-reason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Mis. nabung dulu untuk hadiah yang lebih besar"
              className="h-10"
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setRejectClaimId(null)} className="rounded-xl">
              Batal
            </Button>
            <Button
              variant="destructive"
              disabled={isPending}
              onClick={handleRejectClaim}
              className="rounded-xl"
            >
              Tolak permintaan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!rejectGoldTradeId} onOpenChange={(o) => !o && setRejectGoldTradeId(null)}>
        <DialogContent className="rounded-xl sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Tolak transaksi emas</DialogTitle>
            <DialogDescription className="text-xs text-pretty">
              Anak akan mendapat notifikasi jika permintaan beli/jual emas ditolak.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="reject-gold-reason" className="text-xs font-semibold">
              Alasan
            </Label>
            <Input
              id="reject-gold-reason"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Mis. diskusi dulu soal tabungan emas"
              className="h-10"
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setRejectGoldTradeId(null)} className="rounded-xl">
              Batal
            </Button>
            <Button
              variant="destructive"
              disabled={isPending}
              onClick={handleRejectGoldTrade}
              className="rounded-xl"
            >
              Tolak transaksi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );

  if (children.length === 0) {
    return (
      <div className="space-y-4">
        <PaEmpty title="Belum ada profil anak">Tambahkan profil anak terlebih dahulu.</PaEmpty>
        <DynamicParentGoldSavingsSection gold={gold} children={children} activeChildId="" />
      </div>
    );
  }

  const savingsDisabledCard = !savingsEnabled ? (
    <PaEmpty
      title="Tabungan digital nonaktif"
      icon={<PiggyBank className="size-5" aria-hidden />}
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
      Aktifkan agar anak bisa menabung energi dari target.
    </PaEmpty>
  ) : null;

  if (!savingsEnabled && !gold.goldSavingsEnabled) {
    return (
      <div className="space-y-4">
        {savingsDisabledCard}
        <DynamicParentGoldSavingsSection gold={gold} children={children} activeChildId={activeChildId} />
      </div>
    );
  }

  if (!savingsEnabled) {
    return (
      <div className="min-w-0 space-y-3 overflow-x-clip">
        {savingsDisabledCard}
        {pendingApprovalsSection}
        <ChildTabSelector
          profiles={children}
          activeChildId={activeChildId}
          onActiveChildIdChange={setActiveChildId}
        />
        <DynamicParentGoldSavingsSection gold={gold} children={children} activeChildId={activeChildId} />
        {approvalRejectDialogs}
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-3 overflow-x-clip">
      {pendingApprovalsSection}

      <ChildTabSelector
        profiles={children}
        activeChildId={activeChildId}
        onActiveChildIdChange={setActiveChildId}
      />

      {activeChild ? (
        <PaStatGrid
          items={[
            { label: "Dompet", value: `${formatEnergy(savable)} ⚡` },
            { label: "Total tabungan", value: `${formatEnergy(totalPocketBalance)} ⚡` },
            { label: "Kantong", value: formatEnergy(pockets.length) },
          ]}
        />
      ) : null}

      {activeChild ? (
        <button
          type="button"
          onClick={() => setPurchaseOpen(true)}
          className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-border bg-card px-3 text-left text-sm font-medium text-foreground transition-colors hover:bg-muted/60"
        >
          <ShoppingBag className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="flex-1">Catat barang yang dibelikan</span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </button>
      ) : null}

      {activeChild ? (
        <ParentPurchaseDialog
          open={purchaseOpen}
          onOpenChange={setPurchaseOpen}
          profileId={activeChild.id}
          childName={activeChild.name}
          childOptions={children.map((child) => ({ id: child.id, name: child.name }))}
          onProfileChange={setActiveChildId}
          walletBalance={savable}
          pockets={pockets}
          onRecorded={handlePurchaseRecorded}
        />
      ) : null}

      <PaSection title="Kantong tabungan" count={pockets.length}>
        {pockets.length === 0 ? (
          <PaEmpty
            title="Belum ada kantong"
            action={
              <button
                type="button"
                onClick={() => setCreatePocketOpen(true)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Plus className="size-4" aria-hidden />
                Buat kantong
              </button>
            }
          >
            Buat kantong pertama untuk {activeChild?.name} agar anak bisa menabung energi.
          </PaEmpty>
        ) : (
          <PaList>
            {pockets.map((pocket) => (
              <SavingsPocketCard
                key={pocket.id}
                pocket={pocket}
                onEdit={() => openEditPocket(pocket)}
                onDelete={() => setDeletePocketTarget(pocket)}
                canDelete={canDeletePocket(pocket)}
                onCancelLock={() => {
                  setCancelLockReason("");
                  setCancelLockTarget(pocket);
                }}
              />
            ))}
          </PaList>
        )}
      </PaSection>

      <DynamicParentGoldSavingsSection gold={gold} children={children} activeChildId={activeChildId} />

      <PaActionBar>
          <Link
            href="/parent/ledger"
            data-compact
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-white px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted cursor-pointer"
          >
            <BookOpen className="size-4" aria-hidden />
            Buku besar
          </Link>
          {activeChild ? (
            <button
              type="button"
              data-compact
              onClick={() => setCreatePocketOpen(true)}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 cursor-pointer"
            >
              <Plus className="size-4" aria-hidden />
              Kantong baru
            </button>
          ) : null}
      </PaActionBar>

      <Dialog
        open={createPocketOpen}
        onOpenChange={(open) => {
          setCreatePocketOpen(open);
          if (!open) {
            setCreateInterestPct("");
            setCreatePocketEmoji(DEFAULT_SAVINGS_POCKET_EMOJI);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">
              Kantong untuk {activeChild?.name}
            </DialogTitle>
            <DialogDescription className="text-xs text-pretty">
              Atur tipe, bunga, dan kunci. Deposito hanya menerima satu setoran.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              handleCreatePocket(new FormData(e.currentTarget));
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="pocket-name" className="text-xs font-semibold">
                Nama kantong
              </Label>
              <Input
                id="pocket-name"
                name="name"
                required
                maxLength={40}
                placeholder="Mis. Tabungan sepeda"
                className="h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Tipe kantong</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPocketType("flexible")}
                  className={cn(
                    "rounded-xl border px-3 py-2.5 text-left text-xs transition-colors",
                    pocketType === "flexible"
                      ? "border-primary/40 bg-primary/5 font-semibold ring-1 ring-primary/40"
                      : "border-border hover:bg-muted/50",
                  )}
                >
                  <span className="block font-semibold">Akumulatif</span>
                  <span className="text-muted-foreground">Banyak setoran</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPocketType("term")}
                  className={cn(
                    "rounded-xl border px-3 py-2.5 text-left text-xs transition-colors",
                    pocketType === "term"
                      ? "border-primary bg-primary/5 font-semibold ring-1 ring-primary/20"
                      : "border-border hover:bg-muted/50",
                  )}
                >
                  <span className="block font-semibold">Deposito</span>
                  <span className="text-muted-foreground">Satu setoran + kunci</span>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pocket-emoji" className="text-xs font-semibold">
                Emoji kantong
              </Label>
              <SavingsPocketEmojiPicker
                id="pocket-emoji"
                name="emoji"
                value={createPocketEmoji}
                onChange={setCreatePocketEmoji}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pocket-target" className="text-xs font-semibold">
                Target (opsional)
              </Label>
              <Input
                id="pocket-target"
                name="targetAmount"
                type="number"
                min={1}
                placeholder="100"
                className="h-10"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="annual-interest" className="text-xs font-semibold">
                  Bunga (%/tahun)
                </Label>
                <Input
                  id="annual-interest"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0.00"
                  value={createInterestPct}
                  onChange={(e) =>
                    setCreateInterestPct((prev) =>
                      sanitizeInterestPercentInput(e.target.value, prev),
                    )
                  }
                  className="h-10 tabular-nums"
                />
                <p className="text-[11px] text-muted-foreground">
                  Maks. {maxAnnualInterestBps / 100}%/tahun. Bank di Indonesia: tabungan
                  ±1–3%, deposito ±3,5–5%. Dihitung dari saldo harian, masuk tiap tanggal 1.
                </p>
              </div>
              {pocketType === "term" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="lock-months" className="text-xs font-semibold">
                    Kunci (bulan)
                  </Label>
                  <Input
                    id="lock-months"
                    name="lockMonths"
                    type="number"
                    min={1}
                    max={36}
                    defaultValue={3}
                    required
                    className="h-10"
                  />
                </div>
              ) : null}
            </div>

            <label className="flex items-center gap-2 rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5 text-xs">
              <input type="checkbox" name="defaultForGoalSave" className="rounded border-input" />
              Kantong default saat anak menabung dari target hadiah
            </label>

            <input type="hidden" name="accentColor" value="#8B5CF6" />
            <DialogFooter>
              <Button
                type="submit"
                disabled={isPending}
                className="h-11 w-full rounded-xl bg-primary font-semibold hover:bg-primary"
              >
                Buat kantong
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!editingPocket}
        onOpenChange={(open) => {
          if (!open) setEditingPocket(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-xl sm:max-w-md">
          {editingPocket ? (
            <>
              <DialogHeader>
                <DialogTitle className="text-base">
                  Ubah kantong {editingPocket.emoji} {editingPocket.name}
                </DialogTitle>
                <DialogDescription className="text-xs text-pretty">
                  {canEditPocketStructure
                    ? "Kantong masih kosong — semua pengaturan bisa diubah."
                    : "Kantong sudah berisi saldo — bunga, kunci, dan koefisien bisa dikoreksi. Tipe kantong tidak bisa diubah."}
                </DialogDescription>
              </DialogHeader>
              <form
                key={editingPocket.id}
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleUpdatePocket(new FormData(e.currentTarget));
                }}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="edit-pocket-name" className="text-xs font-semibold">
                    Nama kantong
                  </Label>
                  <Input
                    id="edit-pocket-name"
                    name="name"
                    required
                    maxLength={40}
                    defaultValue={editingPocket.name}
                    className="h-10"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Tipe kantong</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!canEditPocketStructure}
                      onClick={() => setEditPocketType("flexible")}
                      className={cn(
                        "rounded-xl border px-3 py-2.5 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                        editPocketType === "flexible"
                          ? "border-primary/40 bg-primary/5 font-semibold ring-1 ring-primary/40"
                          : "border-border hover:bg-muted/50",
                      )}
                    >
                      <span className="block font-semibold">Akumulatif</span>
                      <span className="text-muted-foreground">Banyak setoran</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canEditPocketStructure}
                      onClick={() => setEditPocketType("term")}
                      className={cn(
                        "rounded-xl border px-3 py-2.5 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                        editPocketType === "term"
                          ? "border-primary bg-primary/5 font-semibold ring-1 ring-primary/20"
                          : "border-border hover:bg-muted/50",
                      )}
                    >
                      <span className="block font-semibold">Deposito</span>
                      <span className="text-muted-foreground">Satu setoran + kunci</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-pocket-emoji" className="text-xs font-semibold">
                    Emoji kantong
                  </Label>
                  <SavingsPocketEmojiPicker
                    id="edit-pocket-emoji"
                    name="emoji"
                    value={editPocketEmoji}
                    onChange={setEditPocketEmoji}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-pocket-target" className="text-xs font-semibold">
                    Target (opsional)
                  </Label>
                  <Input
                    id="edit-pocket-target"
                    name="targetAmount"
                    type="number"
                    min={1}
                    defaultValue={editingPocket.target_amount ?? ""}
                    placeholder="100"
                    className="h-10"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-annual-interest" className="text-xs font-semibold">
                      Bunga (%/tahun)
                    </Label>
                    <Input
                      id="edit-annual-interest"
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder="0.00"
                      value={editInterestPct}
                      onChange={(e) =>
                        setEditInterestPct((prev) =>
                          sanitizeInterestPercentInput(e.target.value, prev),
                        )
                      }
                      disabled={false}
                      className="h-10 tabular-nums"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Maks. {maxAnnualInterestBps / 100}%/tahun · 2 desimal
                      {canCorrectInterest ? " · bunga lama tidak berubah" : ""}
                    </p>
                  </div>
                  {editPocketType === "term" ? (
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-lock-months" className="text-xs font-semibold">
                        Kunci (bulan)
                      </Label>
                      <Input
                        id="edit-lock-months"
                        name="lockMonths"
                        type="number"
                        min={1}
                        max={36}
                        defaultValue={editingPocket.lock_months ?? 3}
                        required
                        className="h-10"
                      />
                      {canCorrectInterest ? (
                        <p className="text-[11px] text-muted-foreground text-pretty">
                          Jatuh tempo dihitung ulang dari tanggal setoran awal.
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                <label className="flex items-center gap-2 rounded-xl border border-border/60 bg-muted/20 px-3 py-2.5 text-xs">
                  <input
                    type="checkbox"
                    name="defaultForGoalSave"
                    defaultChecked={editingPocket.default_for_goal_save}
                    className="rounded border-input"
                  />
                  Kantong default saat anak menabung dari target hadiah
                </label>

                <input type="hidden" name="accentColor" value={editingPocket.accent_color} />
                <DialogFooter className="flex-col gap-2 sm:flex-col">
                  {canDeletePocket(editingPocket) ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isPending}
                      onClick={() => {
                        setDeletePocketTarget(editingPocket);
                        setEditingPocket(null);
                      }}
                      className="h-11 w-full rounded-xl border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
                    >
                      <Trash2 className="size-4" aria-hidden />
                      Hapus kantong
                    </Button>
                  ) : (
                    <p className="text-center text-xs text-muted-foreground text-pretty">
                      {deleteBlockedReason(editingPocket)}
                    </p>
                  )}
                  <Button
                    type="submit"
                    disabled={isPending}
                    className="h-11 w-full rounded-xl bg-primary font-semibold hover:bg-primary"
                  >
                    Simpan perubahan
                  </Button>
                </DialogFooter>
              </form>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!cancelLockTarget}
        onOpenChange={(open) => {
          if (!open) setCancelLockTarget(null);
        }}
      >
        <DialogContent className="rounded-xl sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Batalkan deposito?</DialogTitle>
            <DialogDescription className="text-xs text-pretty">
              {cancelLockTarget ? (
                <>
                  <strong>
                    {formatEnergy(cancelLockTarget.balance)} ⚡
                  </strong>{" "}
                  dari <strong>{cancelLockTarget.emoji} {cancelLockTarget.name}</strong> (pokok + bunga
                  yang sudah masuk) kembali ke dompet {activeChild?.name}
                  {cancelLockTarget.locked_until
                    ? `, padahal baru jatuh tempo ${new Date(cancelLockTarget.locked_until).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`
                    : ""}
                  . <strong>Bunga bulan ini hangus.</strong> {activeChild?.name} akan diberi tahu.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="cancel-lock-reason" className="text-xs font-semibold">
              Alasan untuk anak <span className="font-normal text-muted-foreground">(opsional)</span>
            </Label>
            <Input
              id="cancel-lock-reason"
              value={cancelLockReason}
              onChange={(e) => setCancelLockReason(e.target.value)}
              maxLength={160}
              placeholder="Mis. untuk beli seragam sekolah"
              className="h-10"
            />
          </div>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setCancelLockTarget(null)}
              className="h-10 w-full rounded-xl"
            >
              Jangan batalkan
            </Button>
            <Button
              type="button"
              disabled={isPending}
              onClick={handleCancelLock}
              className="h-10 w-full rounded-xl bg-primary font-semibold hover:bg-primary/90"
            >
              Ya, kembalikan ke dompet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!deletePocketTarget}
        onOpenChange={(open) => {
          if (!open) setDeletePocketTarget(null);
        }}
      >
        <DialogContent className="rounded-xl sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Hapus kantong?</DialogTitle>
            <DialogDescription className="text-xs text-pretty">
              {deletePocketTarget ? (
                <>
                  Kantong <strong>{deletePocketTarget.emoji} {deletePocketTarget.name}</strong>{" "}
                  ({deletePocketTarget.pocket_type === "term" ? "deposito" : "tabungan"}) akan
                  dihapus permanen.{" "}
                  {deletePocketTarget.balance > 0 ? (
                    <>
                      Sisa <strong>{formatEnergy(deletePocketTarget.balance)} ⚡</strong> kembali ke dompet{" "}
                      {activeChild?.name}, tercatat di riwayat, dan {activeChild?.name} diberi tahu.
                      {effectiveAnnualBps(deletePocketTarget) > 0
                        ? " Bunga bulan ini yang belum dibayar ikut hangus."
                        : ""}
                    </>
                  ) : (
                    "Kantongnya sudah kosong."
                  )}
                  {deletePocketTarget.default_for_goal_save
                    ? " Kantong default tabung-dari-target pindah ke kantong tabungan lain yang tertua."
                    : ""}
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => setDeletePocketTarget(null)}
              className="h-10 w-full rounded-xl"
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={isPending}
              onClick={handleDeletePocket}
              className="h-10 w-full rounded-xl bg-red-600 font-semibold hover:bg-red-700"
            >
              {isPending ? "Menghapus…" : "Ya, hapus kantong"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {approvalRejectDialogs}
    </div>
  );
}
