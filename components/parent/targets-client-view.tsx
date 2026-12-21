"use client";

import { useMemo, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { PaActionBar } from "@/components/parent/ui/pa-action-bar";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  Gift,
  Archive,
  CheckCircle2,
  Pencil,
  ChevronDown,
  ArrowLeftRight,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChildTabSelector } from "@/components/parent/child-tab-selector";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  createGoal,
  updateGoal,
  toggleGoalStatus,
  deleteGoal,
  transferGoalHpAction,
} from "@/app/parent/targets/actions";
import type { ChildProfile, Goal } from "@/types/database";
import { IncidentalRewardDialog } from "@/components/parent/incidental-reward-dialog";
import { cn } from "@/lib/utils";
import { formatEnergy } from "@/lib/energy/format-energy";
import { PaChip, PaEmpty, PaList, PaSection, PaSwitch } from "@/components/parent/ui/pa-ui";
import { useParentListCache } from "@/lib/hooks/use-parent-list-cache";
import { parentQueryKeys } from "@/lib/parent/query-keys";

interface TargetsClientViewProps {
  children: ChildProfile[];
  initialGoals: Goal[];
  activeChildId: string;
  onActiveChildIdChange: (childId: string) => void;
}

function CollapsibleSection({
  title,
  icon: Icon,
  count,
  isOpen,
  onToggle,
  iconClassName,
  children,
}: {
  title: string;
  icon: LucideIcon;
  count: number;
  isOpen: boolean;
  onToggle: () => void;
  iconClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-white">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2 text-left transition-colors hover:bg-muted/50 cursor-pointer"
      >
        <span className="flex min-w-0 items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <Icon className={cn("h-3.5 w-3.5 shrink-0", iconClassName)} aria-hidden />
          <span className="truncate">{title}</span>
          <span className="shrink-0 text-muted-foreground">({count})</span>
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
            isOpen && "rotate-180",
          )}
          aria-hidden
        />
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="border-t border-border">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FormSwitch({ checked, onToggle }: { checked: boolean; onToggle: () => void }) {
  return <PaSwitch checked={checked} onCheckedChange={onToggle} className="-my-2 -mr-2" />;
}

export function TargetsClientView({
  children,
  initialGoals,
  activeChildId,
  onActiveChildIdChange,
}: TargetsClientViewProps) {
  const familyId = children[0]?.family_id ?? "default";
  const [goals, setGoals] = useParentListCache<Goal[]>(
    parentQueryKeys.targets(familyId),
    initialGoals,
  );
  const [isOpen, setIsOpen] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState("");
  const [targetHp, setTargetHp] = useState("100");
  const [makeActive, setMakeActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [completedOpen, setCompletedOpen] = useState(false);
  const [archivedOpen, setArchivedOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferFromId, setTransferFromId] = useState("");
  const [transferToId, setTransferToId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferNote, setTransferNote] = useState("");
  const [transferError, setTransferError] = useState<string | null>(null);
  const [rewardOpen, setRewardOpen] = useState(false);

  const isEditMode = editingGoalId !== null;
  const activeChild = children.find((c) => c.id === activeChildId);
  const childGoals = goals.filter((g) => g.profile_id === activeChildId);

  const activeGoals = childGoals.filter((g) => g.status === "active");
  const readyToClaimGoals = childGoals.filter((g) => g.status === "ready_to_claim");
  const completedGoals = childGoals.filter((g) => g.status === "completed");
  const archivedGoals = childGoals.filter((g) => g.status === "archived");

  const goalsWithHp = activeGoals.filter((g) => g.current_hp > 0);
  const goalsWithRoom = activeGoals.filter((g) => g.current_hp < g.target_hp);
  const canTransferHp =
    activeGoals.length >= 2 && goalsWithHp.length > 0 && goalsWithRoom.length > 0;

  const transferMax = useMemo(() => {
    const from = activeGoals.find((g) => g.id === transferFromId);
    const to = activeGoals.find((g) => g.id === transferToId);
    if (!from || !to || from.id === to.id) return 0;
    return Math.min(from.current_hp, to.target_hp - to.current_hp);
  }, [activeGoals, transferFromId, transferToId]);

  const goalsByProfile = useMemo(() => {
    return children.reduce<Record<string, Goal[]>>((acc, child) => {
      acc[child.id] = goals.filter((g) => g.profile_id === child.id);
      return acc;
    }, {});
  }, [children, goals]);

  const resetForm = () => {
    setEditingGoalId(null);
    setTitle("");
    setTargetHp("100");
    setMakeActive(true);
    setFormError(null);
  };

  const openCreateDialog = () => {
    resetForm();
    setIsOpen(true);
  };

  const openEditDialog = (goal: Goal) => {
    if (goal.status === "completed") {
      toast.error("Target yang sudah selesai tidak dapat diedit.");
      return;
    }
    setEditingGoalId(goal.id);
    setTitle(goal.title);
    setTargetHp(String(goal.target_hp));
    setMakeActive(goal.status === "active");
    setFormError(null);
    setIsOpen(true);
  };

  const handleDialogOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) resetForm();
  };

  const handleSubmitGoal = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const formData = new FormData();
    formData.set("title", title);
    formData.set("targetHp", targetHp);

    startTransition(async () => {
      if (isEditMode && editingGoalId) {
        formData.set("goalId", editingGoalId);
        const res = await updateGoal(null, formData);
        if (res?.error) {
          setFormError(res.error);
          toast.error(res.error);
        } else if (res?.success && res.goal) {
          setGoals((prev) =>
            prev.map((g) => (g.id === editingGoalId ? (res.goal as Goal) : g)),
          );
          toast.success("Target hadiah berhasil diperbarui.");
          setIsOpen(false);
          resetForm();
        }
        return;
      }

      formData.set("childId", activeChildId);
      formData.set("makeActive", String(makeActive));
      const res = await createGoal(null, formData);
      if (res?.error) {
        setFormError(res.error);
        toast.error(res.error);
      } else if (res?.success && res.goal) {
        setGoals((prev) => [res.goal as Goal, ...prev]);
        toast.success("Target hadiah baru berhasil dibuat! 🎁");
        setIsOpen(false);
        resetForm();
      }
    });
  };

  const handleToggleStatus = (
    goalId: string,
    currentStatus: "active" | "ready_to_claim" | "completed" | "archived",
  ) => {
    if (currentStatus === "completed" || currentStatus === "ready_to_claim") {
      toast.error(
        currentStatus === "ready_to_claim"
          ? "Target sedang menunggu pilihan anak (cair atau tabung)."
          : "Target hadiah yang sudah diklaim/selesai tidak bisa diubah statusnya.",
      );
      return;
    }

    const nextStatus = currentStatus === "active" ? "archived" : "active";

    setGoals((prev) =>
      prev.map((g) => (g.id === goalId ? { ...g, status: nextStatus } : g)),
    );

    startTransition(async () => {
      const res = await toggleGoalStatus(goalId, currentStatus);
      if (res?.error) {
        setGoals((prev) =>
          prev.map((g) => (g.id === goalId ? { ...g, status: currentStatus } : g)),
        );
        toast.error(res.error);
      } else {
        toast.success(
          nextStatus === "active"
            ? "Target hadiah berhasil diaktifkan!"
            : "Target hadiah diarsipkan sementara.",
        );
      }
    });
  };

  const resetTransferForm = () => {
    setTransferFromId("");
    setTransferToId("");
    setTransferAmount("");
    setTransferNote("");
    setTransferError(null);
  };

  const openTransferDialog = () => {
    const defaultFrom = goalsWithHp[0]?.id ?? "";
    const defaultTo =
      goalsWithRoom.find((g) => g.id !== defaultFrom)?.id ?? goalsWithRoom[0]?.id ?? "";
    setTransferFromId(defaultFrom);
    setTransferToId(defaultTo);
    setTransferAmount("");
    setTransferNote("");
    setTransferError(null);
    setTransferOpen(true);
  };

  const handleTransferOpenChange = (open: boolean) => {
    setTransferOpen(open);
    if (!open) resetTransferForm();
  };

  const handleTransferSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTransferError(null);

    const amount = Number.parseInt(transferAmount, 10);
    if (!transferFromId || !transferToId) {
      setTransferError("Pilih target asal dan tujuan.");
      return;
    }
    if (transferFromId === transferToId) {
      setTransferError("Target asal dan tujuan harus berbeda.");
      return;
    }
    if (!Number.isInteger(amount) || amount < 1) {
      setTransferError("Jumlah energi minimal 1.");
      return;
    }
    if (amount > transferMax) {
      setTransferError(`Maksimal ${transferMax} ⚡ dapat dipindahkan.`);
      return;
    }

    const previousGoals = [...goals];
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id === transferFromId) {
          return { ...g, current_hp: g.current_hp - amount };
        }
        if (g.id === transferToId) {
          const newHp = g.current_hp + amount;
          return {
            ...g,
            current_hp: newHp,
            status: newHp >= g.target_hp ? ("completed" as const) : g.status,
          };
        }
        return g;
      }),
    );

    startTransition(async () => {
      const res = await transferGoalHpAction(
        activeChildId,
        transferFromId,
        transferToId,
        amount,
        transferNote,
      );
      if (res?.error) {
        setGoals(previousGoals);
        setTransferError(res.error);
        toast.error(res.error);
      } else {
        toast.success(`Berhasil memindahkan ${amount} ⚡ antar target!`);
        setTransferOpen(false);
        resetTransferForm();
      }
    });
  };

  const handleDelete = (goal: Goal) => {
    const confirmText =
      goal.current_hp > 0
        ? `Hapus target ini? ${formatEnergy(goal.current_hp)} ⚡ di dalamnya akan kembali ke dompet anak.`
        : "Apakah Anda yakin ingin menghapus target hadiah ini secara permanen?";
    if (!confirm(confirmText)) {
      return;
    }

    const previousGoals = [...goals];
    setGoals((prev) => prev.filter((g) => g.id !== goal.id));

    startTransition(async () => {
      const res = await deleteGoal(goal.id);
      if (res?.error) {
        setGoals(previousGoals);
        toast.error(res.error);
      } else {
        toast.success(
          goal.current_hp > 0
            ? `Target dihapus. ${formatEnergy(goal.current_hp)} ⚡ kembali ke dompet anak.`
            : "Target hadiah berhasil dihapus.",
        );
      }
    });
  };

  return (
    <>
    <Dialog open={isOpen} onOpenChange={handleDialogOpenChange}>
      <div className="space-y-3 pb-12">
        <ChildTabSelector
          profiles={children}
          activeChildId={activeChildId}
          onActiveChildIdChange={onActiveChildIdChange}
        />

        {/* Target Aktif */}
        <PaSection
          title="Target aktif"
          count={activeGoals.length}
          action={
            canTransferHp ? (
              <button
                type="button"
                onClick={openTransferDialog}
                className="-my-2 inline-flex min-h-11 items-center gap-1 text-[13px] font-medium text-primary hover:text-primary/80 cursor-pointer"
              >
                <ArrowLeftRight className="size-3.5" aria-hidden />
                Pindahkan energi
              </button>
            ) : null
          }
        >
          {activeGoals.length === 0 ? (
            <PaEmpty title="Tidak ada target aktif">
              Aktifkan target dari arsip atau buat yang baru.
            </PaEmpty>
          ) : (
            <PaList>
              {activeGoals.map((goal) => {
                const progress = Math.min(100, (goal.current_hp / goal.target_hp) * 100);

                return (
                  <motion.li key={goal.id} layout className="flex items-center gap-1 pr-1">
                    <button
                      type="button"
                      onClick={() => openEditDialog(goal)}
                      className="min-w-0 flex-1 py-2.5 pl-3 text-left transition-colors hover:bg-muted/50 cursor-pointer"
                      aria-label={`Edit target ${goal.title}`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="min-w-0 text-sm font-medium leading-snug break-words text-foreground [overflow-wrap:anywhere]">
                          {goal.title}
                        </p>
                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                          <span className="font-semibold text-foreground">
                            {formatEnergy(goal.current_hp)}
                          </span>
                          /{formatEnergy(goal.target_hp)} ⚡
                        </span>
                      </div>
                      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {Math.round(progress)}% · kurang{" "}
                        <span className="tabular-nums">
                          {formatEnergy(Math.max(0, goal.target_hp - goal.current_hp))}
                        </span>{" "}
                        ⚡
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleStatus(goal.id, goal.status)}
                      className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground/70 transition-colors cursor-pointer hover:bg-muted"
                      title="Arsipkan Target"
                      aria-label="Arsipkan target"
                    >
                      <Archive className="size-4" aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(goal)}
                      className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground/70 transition-colors cursor-pointer hover:bg-red-50 hover:text-red-600"
                      title="Hapus Target"
                      aria-label="Hapus target"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </motion.li>
                );
              })}
            </PaList>
          )}
        </PaSection>

        {readyToClaimGoals.length > 0 && (
          <PaSection title="Siap dipilih anak" count={readyToClaimGoals.length}>
            <PaList>
              {readyToClaimGoals.map((goal) => (
                <li key={goal.id} className="flex items-center gap-2 px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-snug break-words text-foreground [overflow-wrap:anywhere]">
                      {goal.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Anak memilih: cairkan jadi hadiah atau tabung.
                    </p>
                  </div>
                  <PaChip tone="amber" className="tabular-nums">
                    {formatEnergy(goal.current_hp)} ⚡
                  </PaChip>
                </li>
              ))}
            </PaList>
          </PaSection>
        )}

        {/* Target Selesai — collapse default */}
        {completedGoals.length > 0 && (
          <CollapsibleSection
            title="Sudah dicapai"
            icon={CheckCircle2}
            count={completedGoals.length}
            isOpen={completedOpen}
            onToggle={() => setCompletedOpen((prev) => !prev)}
          >
            <ul className="divide-y divide-border">
              {completedGoals.map((goal) => (
                <li key={goal.id} className="flex items-center gap-2 py-1 pl-3 pr-1">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-snug break-words text-foreground [overflow-wrap:anywhere]">
                      {goal.title}
                    </p>
                    <p className="text-xs tabular-nums text-muted-foreground">
                      Selesai · {formatEnergy(goal.target_hp)} ⚡
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(goal)}
                    className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground/70 transition-colors cursor-pointer hover:bg-red-50 hover:text-red-600"
                    title="Hapus Target"
                    aria-label="Hapus target"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </CollapsibleSection>
        )}

        {/* Target Diarsipkan — collapse default */}
        <CollapsibleSection
          title="Diarsipkan"
          icon={Archive}
          count={archivedGoals.length}
          isOpen={archivedOpen}
          onToggle={() => setArchivedOpen((prev) => !prev)}
        >
          {archivedGoals.length === 0 ? (
            <p className="px-3 py-3 text-center text-xs text-muted-foreground">
              Tidak ada target yang diarsipkan.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {archivedGoals.map((goal) => (
                <li key={goal.id} className="flex items-center gap-1 pr-1">
                  <button
                    type="button"
                    onClick={() => openEditDialog(goal)}
                    className="min-w-0 flex-1 py-2 pl-3 text-left transition-colors hover:bg-muted/50 cursor-pointer"
                    aria-label={`Edit target ${goal.title}`}
                  >
                    <p className="text-sm leading-snug break-words text-foreground [overflow-wrap:anywhere]">
                      {goal.title}
                    </p>
                    <p className="text-xs tabular-nums text-muted-foreground">
                      {formatEnergy(goal.current_hp)}/{formatEnergy(goal.target_hp)} ⚡
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(goal.id, goal.status)}
                    className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-2.5 text-[13px] font-medium text-primary transition-colors hover:bg-muted cursor-pointer"
                  >
                    Aktifkan
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(goal)}
                    className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground/70 transition-colors cursor-pointer hover:bg-red-50 hover:text-red-600"
                    title="Hapus Target"
                    aria-label="Hapus target"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </CollapsibleSection>
      </div>

      {/* Bilah aksi di slot tetap atas navigasi bawah (lihat PaActionBar). */}
      <PaActionBar>
          <button
            type="button"
            data-compact
            onClick={() => setRewardOpen(true)}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-white px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted cursor-pointer"
          >
            <Gift className="h-4 w-4" aria-hidden />
            Reward
          </button>
          <button
            type="button"
            data-compact
            onClick={openCreateDialog}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Tambah Target
          </button>
      </PaActionBar>

      <DialogContent className="max-w-sm rounded-xl border border-border bg-white">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-2 text-center text-base font-semibold text-foreground">
            {isEditMode ? (
              <>
                <Pencil className="h-5 w-5 text-primary" />
                Edit Target Hadiah
              </>
            ) : (
              <>
                <Gift className="h-5 w-5 text-primary" />
                Target Baru untuk {activeChild?.name}
              </>
            )}
          </DialogTitle>
          <DialogDescription className="text-center text-xs text-muted-foreground">
            {isEditMode
              ? "Ubah nama hadiah atau target energi yang dibutuhkan."
              : `Tentukan hadiah seru untuk memotivasi ${activeChild?.name}.`}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmitGoal} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="title" className="text-xs font-semibold text-foreground">
              Nama Hadiah
            </Label>
            <Input
              id="title"
              placeholder="Misal: Mainan Lego Baru, Tiket Renang"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-9 rounded-xl border-border bg-white text-sm focus-visible:ring-primary/40"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="targetHp" className="text-xs font-semibold text-foreground">
              Target energi ⚡
            </Label>
            <Input
              id="targetHp"
              type="number"
              min="1"
              value={targetHp}
              onChange={(e) => setTargetHp(e.target.value)}
              className="h-9 rounded-xl border-border bg-white text-sm focus-visible:ring-primary/40"
              required
            />
            <p className="text-[11px] text-muted-foreground">
              Semakin besar hadiahnya, semakin tinggi energi yang harus dikumpulkan.
            </p>
          </div>

          {!isEditMode && (
            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-muted/50 p-2.5">
              <FormSwitch checked={makeActive} onToggle={() => setMakeActive(!makeActive)} />
              <div className="space-y-0.5 text-left">
                <span className="block text-xs font-semibold leading-none text-foreground">
                  Aktifkan Sekarang
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Langsung jadikan target aktif yang dikumpulkan anak.
                </span>
              </div>
            </div>
          )}

          {formError && (
            <p
              className="rounded-lg border border-red-100 bg-red-50 p-2.5 text-center text-xs font-semibold text-red-600"
              role="alert"
            >
              {formError}
            </p>
          )}

          <DialogFooter className="pt-2">
            <Button
              type="submit"
              disabled={isPending}
              className="h-10 w-full rounded-xl bg-primary text-sm font-semibold text-white hover:bg-primary"
            >
              {isPending
                ? "Menyimpan..."
                : isEditMode
                  ? "Simpan Perubahan"
                  : "Simpan Target Hadiah"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <Dialog open={transferOpen} onOpenChange={handleTransferOpenChange}>
      <DialogContent className="max-w-sm rounded-xl border border-border bg-white">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-2 text-center text-base font-semibold text-foreground">
            <ArrowLeftRight className="h-5 w-5 text-primary" aria-hidden />
            Transfer Energi
          </DialogTitle>
          <DialogDescription className="text-center text-xs text-muted-foreground">
            Pindahkan energi dari satu target aktif ke target lain milik {activeChild?.name}.
            Energi tidak masuk ke ledger — hanya dialihkan antar target.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleTransferSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="transfer-from" className="text-xs font-semibold text-foreground">
              Dari target
            </Label>
            <select
              id="transfer-from"
              value={transferFromId}
              onChange={(e) => {
                setTransferFromId(e.target.value);
                setTransferAmount("");
              }}
              required
              className="h-9 w-full rounded-xl border border-border bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="">— Pilih target asal —</option>
              {goalsWithHp.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title} ({formatEnergy(g.current_hp)} ⚡ tersedia)
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="transfer-to" className="text-xs font-semibold text-foreground">
              Ke target
            </Label>
            <select
              id="transfer-to"
              value={transferToId}
              onChange={(e) => {
                setTransferToId(e.target.value);
                setTransferAmount("");
              }}
              required
              className="h-9 w-full rounded-xl border border-border bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            >
              <option value="">— Pilih target tujuan —</option>
              {goalsWithRoom
                .filter((g) => g.id !== transferFromId)
                .map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title} ({formatEnergy(g.current_hp)}/{formatEnergy(g.target_hp)} ⚡ · sisa{" "}
                    {g.target_hp - g.current_hp})
                  </option>
                ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="transfer-amount" className="text-xs font-semibold text-foreground">
              Jumlah energi
            </Label>
            <Input
              id="transfer-amount"
              type="number"
              min={1}
              max={transferMax > 0 ? transferMax : undefined}
              value={transferAmount}
              onChange={(e) => setTransferAmount(e.target.value)}
              placeholder={transferMax > 0 ? `Maks. ${transferMax} ⚡` : "Pilih target dulu"}
              disabled={transferMax <= 0}
              className="h-9 rounded-xl border-border bg-white text-sm focus-visible:ring-primary/40"
              required
            />
            {transferMax > 0 ? (
              <button
                type="button"
                data-compact
                onClick={() => setTransferAmount(String(transferMax))}
                className="text-[11px] font-semibold text-primary hover:text-primary cursor-pointer"
              >
                Isi maksimal ({transferMax} ⚡)
              </button>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="transfer-note" className="text-xs font-semibold text-foreground">
              Catatan (opsional)
            </Label>
            <Input
              id="transfer-note"
              value={transferNote}
              onChange={(e) => setTransferNote(e.target.value)}
              maxLength={200}
              placeholder="Misal: Alihkan ke target mainan"
              className="h-9 rounded-xl border-border bg-white text-sm focus-visible:ring-primary/40"
            />
          </div>

          {transferError ? (
            <p
              className="rounded-lg border border-red-100 bg-red-50 p-2.5 text-center text-xs font-semibold text-red-600"
              role="alert"
            >
              {transferError}
            </p>
          ) : null}

          <DialogFooter className="pt-2">
            <Button
              type="submit"
              disabled={isPending || transferMax <= 0}
              className="h-10 w-full rounded-xl bg-primary text-sm font-semibold text-white hover:bg-primary"
            >
              {isPending ? "Memindahkan..." : "Pindahkan energi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <IncidentalRewardDialog
      open={rewardOpen}
      onOpenChange={setRewardOpen}
      children={children}
      goalsByProfile={goalsByProfile}
      activeChildId={activeChildId}
      onActiveChildIdChange={onActiveChildIdChange}
      onSuccess={({ goal }) => {
        if (goal) {
          setGoals((prev) => prev.map((g) => (g.id === goal.id ? goal : g)));
        }
      }}
    />
    </>
  );
}
