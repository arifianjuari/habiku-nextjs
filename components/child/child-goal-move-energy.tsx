"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import type { Goal } from "@/types/database";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { moveEnergyAction } from "@/app/child/targets/actions";
import { childQueryKeys } from "@/lib/child/query-keys";
import { kidButtonClass } from "@/components/child/ui/kid-ui";
import { formatEnergy } from "@/lib/energy/format-energy";
import { cn } from "@/lib/utils";

type Direction = "fill" | "take";

type ChildGoalMoveEnergyProps = {
  goal: Goal;
  walletBalance: number;
  /** Target arsip hanya bisa diambil energinya, tidak diisi. */
  allowFill?: boolean;
};

/**
 * Konsep v2 · K3: anak sendiri yang memindahkan energi antara dompet dan target.
 */
export function ChildGoalMoveEnergy({
  goal,
  walletBalance,
  allowFill = true,
}: ChildGoalMoveEnergyProps) {
  const [direction, setDirection] = useState<Direction | null>(null);
  const [amountText, setAmountText] = useState("");
  const [isPending, startTransition] = useTransition();
  const queryClient = useQueryClient();

  const room = Math.max(0, goal.target_hp - goal.current_hp);
  const maxAmount =
    direction === "fill" ? Math.min(walletBalance, room) : direction === "take" ? goal.current_hp : 0;
  const amount = Number(amountText);
  const amountValid = Number.isInteger(amount) && amount >= 1 && amount <= maxAmount;

  const canFill = allowFill && goal.status === "active" && room > 0 && walletBalance > 0;
  const canTake = goal.current_hp > 0;

  if (!canFill && !canTake) return null;

  const open = (next: Direction) => {
    setDirection(next);
    const suggested = next === "fill" ? Math.min(walletBalance, room) : goal.current_hp;
    setAmountText(suggested > 0 ? String(suggested) : "");
  };

  const close = () => {
    setDirection(null);
    setAmountText("");
  };

  const submit = () => {
    if (!direction || !amountValid) return;
    startTransition(async () => {
      const res =
        direction === "fill"
          ? await moveEnergyAction(goal.profile_id, null, goal.id, amount)
          : await moveEnergyAction(goal.profile_id, goal.id, null, amount);
      if ("error" in res && res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(
        direction === "fill"
          ? `${amount} ⚡ masuk ke «${goal.title}».`
          : `${amount} ⚡ kembali ke dompet.`,
      );
      void queryClient.invalidateQueries({ queryKey: childQueryKeys.targets(goal.profile_id) });
      void queryClient.invalidateQueries({ queryKey: childQueryKeys.home(goal.profile_id) });
      void queryClient.invalidateQueries({ queryKey: childQueryKeys.savings(goal.profile_id) });
      close();
    });
  };

  return (
    <>
      <div className="flex gap-2">
        {canFill ? (
          <button
            type="button"
            className={cn(kidButtonClass("rose"), "flex-1 px-3 text-base")}
            onClick={() => open("fill")}
          >
            <ArrowDownToLine className="size-5" aria-hidden />
            Isi energi
          </button>
        ) : null}
        {canTake ? (
          <button
            type="button"
            className={cn(kidButtonClass("plain"), "flex-1 px-3 text-base")}
            onClick={() => open("take")}
          >
            <ArrowUpFromLine className="size-5" aria-hidden />
            Ambil
          </button>
        ) : null}
      </div>

      <Dialog open={direction !== null} onOpenChange={(next) => (!next ? close() : null)}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-center font-kid text-xl">
              {direction === "fill" ? `Isi «${goal.title}»` : `Ambil dari «${goal.title}»`}
            </DialogTitle>
            <DialogDescription className="text-center text-sm">
              {direction === "fill"
                ? `Dompet: ${formatEnergy(walletBalance)} ⚡ · butuh ${formatEnergy(room)} ⚡ lagi.`
                : `Di target ini ada ${formatEnergy(goal.current_hp)} ⚡. Energinya kembali ke dompet.`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5 py-2">
            <label htmlFor={`move-${goal.id}`} className="text-sm font-semibold text-stone-700">
              Jumlah energi ⚡
            </label>
            <Input
              className="h-14 rounded-2xl text-center font-kid text-2xl font-semibold"
              id={`move-${goal.id}`}
              type="number"
              inputMode="numeric"
              min={1}
              max={maxAmount}
              value={amountText}
              onChange={(e) => setAmountText(e.target.value)}
            />
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                { label: "¼", value: Math.floor(maxAmount / 4) },
                { label: "½", value: Math.floor(maxAmount / 2) },
                { label: "Semua", value: maxAmount },
              ]
                .filter((option) => option.value >= 1)
                .map((option) => (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => setAmountText(String(option.value))}
                    className="min-h-11 flex-1 cursor-pointer rounded-xl border-2 border-[#F0E4D3] bg-white px-3 text-sm font-semibold text-stone-700 hover:bg-stone-50"
                  >
                    {option.label} · {formatEnergy(option.value)}
                  </button>
                ))}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <button type="button" onClick={close} className={cn(kidButtonClass("plain"), "flex-1")} disabled={isPending}>
              Batal
            </button>
            <button
              type="button"
              onClick={submit}
              className={cn(kidButtonClass(direction === "take" ? "amber" : "rose"), "flex-1")}
              disabled={isPending || !amountValid}
            >
              {isPending ? "Memindahkan..." : "Pindahkan"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
