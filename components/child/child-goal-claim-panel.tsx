"use client";

import { kidButtonClass } from "@/components/child/ui/kid-ui";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Gift, PiggyBank, Sparkles } from "lucide-react";
import type { Goal } from "@/types/database";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  requestGoalRewardRedeemAction,
  saveGoalHpToSavingsAction,
} from "@/app/child/targets/actions";
import { useQueryClient } from "@tanstack/react-query";
import { childQueryKeys } from "@/lib/child/query-keys";

type ChildGoalClaimPanelProps = {
  goal: Goal;
  goalSaveEnabled: boolean;
};

export function ChildGoalClaimPanel({ goal, goalSaveEnabled }: ChildGoalClaimPanelProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const queryClient = useQueryClient();

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: childQueryKeys.targets(goal.profile_id) });
    void queryClient.invalidateQueries({ queryKey: childQueryKeys.savings(goal.profile_id) });
    void queryClient.invalidateQueries({ queryKey: childQueryKeys.home(goal.profile_id) });
  };

  const handleRedeem = () => {
    startTransition(async () => {
      const res = await requestGoalRewardRedeemAction(goal.id);
      if (res.error) toast.error(res.error);
      else {
        toast.success("Permintaan hadiah dikirim ke Papa/Mama!");
        setOpen(false);
        invalidate();
      }
    });
  };

  const handleSave = () => {
    startTransition(async () => {
      const res = await saveGoalHpToSavingsAction(goal.id);
      if (res.error) toast.error(res.error);
      else {
        toast.success("Energi berhasil ditabung ke kantong!");
        setOpen(false);
        invalidate();
      }
    });
  };

  return (
    <>
      <button
        type="button"
        className={kidButtonClass("green", { block: true, size: "lg" })}
        onClick={() => setOpen(true)}
      >
        <Sparkles className="size-5" aria-hidden />
        Klaim hadiahku
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-center font-kid text-2xl">
              Target tercapai! 🎉
            </DialogTitle>
            <DialogDescription className="text-center text-sm">
              Kamu sudah mengumpulkan {goal.current_hp} energi untuk «{goal.title}».
              Mau dicairkan jadi hadiah, atau ditabung dulu?
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <button
              type="button"
              disabled={isPending}
              onClick={handleRedeem}
              className="flex min-h-20 w-full cursor-pointer items-center gap-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4 text-left transition-colors hover:bg-emerald-100 disabled:opacity-50"
            >
              <Gift className="size-8 shrink-0 text-emerald-700" aria-hidden />
              <div>
                <p className="font-kid text-lg font-semibold text-emerald-900">Cairkan hadiah</p>
                <p className="text-sm text-emerald-800">
                  Papa/Mama akan menyetujui hadiah fisikmu.
                </p>
              </div>
            </button>

            {goalSaveEnabled ? (
              <button
                type="button"
                disabled={isPending}
                onClick={handleSave}
                className="flex min-h-20 w-full cursor-pointer items-center gap-3 rounded-2xl border-2 border-violet-200 bg-violet-50 p-4 text-left transition-colors hover:bg-violet-100 disabled:opacity-50"
              >
                <PiggyBank className="size-8 shrink-0 text-violet-700" aria-hidden />
                <div>
                  <p className="font-kid text-lg font-semibold text-violet-900">Tabung energi</p>
                  <p className="text-sm text-violet-800">
                    Energi masuk kantong tabungan (bisa dapat bunga!).
                  </p>
                </div>
              </button>
            ) : null}
          </div>

          <DialogFooter>
            <button type="button" onClick={() => setOpen(false)} className={kidButtonClass("plain", { block: true })}>
              Nanti dulu
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
