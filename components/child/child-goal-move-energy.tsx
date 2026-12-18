"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import type { Goal } from "@/types/database";
import { Button } from "@/components/ui/button";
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
          <Button
            type="button"
            size="sm"
            className="flex-1 gap-1 rounded-xl bg-rose-600 text-xs font-bold hover:bg-rose-700"
            onClick={() => open("fill")}
          >
            <ArrowDownToLine className="size-3.5" aria-hidden />
            Isi dari dompet
          </Button>
        ) : null}
        {canTake ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="flex-1 gap-1 rounded-xl text-xs font-bold"
            onClick={() => open("take")}
          >
            <ArrowUpFromLine className="size-3.5" aria-hidden />
            Ambil ke dompet
          </Button>
        ) : null}
      </div>

      <Dialog open={direction !== null} onOpenChange={(next) => (!next ? close() : null)}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-center font-heading">
              {direction === "fill" ? `Isi «${goal.title}»` : `Ambil dari «${goal.title}»`}
            </DialogTitle>
            <DialogDescription className="text-center text-xs">
              {direction === "fill"
                ? `Dompet: ${walletBalance} ⚡ · butuh ${room} ⚡ lagi.`
                : `Di target ini ada ${goal.current_hp} ⚡.`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5 py-2">
            <label htmlFor={`move-${goal.id}`} className="text-xs font-semibold text-slate-700">
              Jumlah energi ⚡
            </label>
            <Input
              id={`move-${goal.id}`}
              type="number"
              inputMode="numeric"
              min={1}
              max={maxAmount}
              value={amountText}
              onChange={(e) => setAmountText(e.target.value)}
            />
            <p className="text-[10px] text-muted-foreground">Maksimal {maxAmount} ⚡.</p>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={close} className="flex-1" disabled={isPending}>
              Batal
            </Button>
            <Button onClick={submit} className="flex-1" disabled={isPending || !amountValid}>
              {isPending ? "Memindahkan..." : "Pindahkan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
