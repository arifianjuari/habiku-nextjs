"use client";

import { useState, useTransition } from "react";
import { PaList, PaSection } from "@/components/parent/ui/pa-ui";
import { formatEnergy } from "@/lib/energy/format-energy";
import { toast } from "sonner";
import { Check, X } from "lucide-react";
import type { PendingTaskRequest } from "@/lib/parent/fetch-family-page-data";
import type { TaskCategory } from "@/lib/database/enums";
import {
  approveTaskRequestAction,
  rejectTaskRequestAction,
} from "@/app/parent/tasks/actions";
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
import { cn } from "@/lib/utils";
import type { Task } from "@/types/database";
import {
  formatMaxSubmissionsFieldLabel,
  formatMaxSubmissionsLabel,
  getFrequencyDisplayLabel,
  normalizeFrequencyForParentForm,
  PARENT_FREQUENCY_OPTIONS,
  type ParentFrequencyType,
} from "@/lib/tasks/mission-frequency";
import { isUnpaidReward } from "@/lib/energy";

const CATEGORY_OPTIONS: { value: TaskCategory; label: string }[] = [
  { value: "ibadah", label: "Ibadah" },
  { value: "belajar", label: "Belajar" },
  { value: "kebersihan", label: "Kebersihan" },
  { value: "olahraga", label: "Olahraga" },
  { value: "lainnya", label: "Lainnya" },
];

type TaskRequestsPanelProps = {
  requests: PendingTaskRequest[];
  onRequestsChange: (requests: PendingTaskRequest[]) => void;
  onTaskCreated?: (task: Task) => void;
};

export function TaskRequestsPanel({
  requests,
  onRequestsChange,
  onTaskCreated,
}: TaskRequestsPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [approveId, setApproveId] = useState<string | null>(null);
  const [rewardPoints, setRewardPoints] = useState("10");
  const [frequencyType, setFrequencyType] = useState<ParentFrequencyType>("daily");
  const [maxSubmissionsPerPeriod, setMaxSubmissionsPerPeriod] = useState("1");
  const [category, setCategory] = useState<TaskCategory>("lainnya");

  const selectedRequest = requests.find((r) => r.id === approveId) ?? null;

  const openApproveDialog = (request: PendingTaskRequest) => {
    setApproveId(request.id);
    setRewardPoints(String(request.requested_reward_points));
    setFrequencyType(
      normalizeFrequencyForParentForm(request.requested_frequency_type ?? "daily"),
    );
    setMaxSubmissionsPerPeriod(
      String(request.requested_max_submissions_per_period ?? 1),
    );
    setCategory("lainnya");
  };

  const closeApproveDialog = () => {
    setApproveId(null);
  };

  const handleReject = (requestId: string) => {
    if (!confirm("Tolak pengajuan misi ini?")) {
      return;
    }

    const previous = requests;
    onRequestsChange(requests.filter((r) => r.id !== requestId));

    startTransition(async () => {
      const res = await rejectTaskRequestAction(requestId);
      if (res.error) {
        onRequestsChange(previous);
        toast.error(res.error);
      } else {
        toast.success("Pengajuan misi ditolak.");
      }
    });
  };

  const handleApprove = () => {
    if (!approveId) return;

    const reward = Number(rewardPoints);
    const maxSubmissions = Number(maxSubmissionsPerPeriod);
    if (!Number.isInteger(reward) || reward < 0) {
      toast.error("Energi harus angka bulat 0 atau lebih (0 = misi tanpa energi).");
      return;
    }
    if (!Number.isFinite(maxSubmissions) || maxSubmissions < 1 || maxSubmissions > 20) {
      toast.error("Batas pengerjaan harus antara 1 dan 20.");
      return;
    }

    const previous = requests;
    onRequestsChange(requests.filter((r) => r.id !== approveId));

    startTransition(async () => {
      const res = await approveTaskRequestAction(
        approveId,
        reward,
        category,
        frequencyType,
        maxSubmissions,
      );
      if (res.error) {
        onRequestsChange(previous);
        toast.error(res.error);
      } else {
        toast.success("Misi baru ditambahkan dari pengajuan anak! 🌟");
        if (res.task) {
          onTaskCreated?.(res.task as Task);
        }
        closeApproveDialog();
      }
    });
  };

  if (requests.length === 0) {
    return null;
  }

  return (
    <>
      <PaSection title="Pengajuan misi dari anak" count={requests.length}>
        <PaList>
          {requests.map((request) => {
            const freqType = request.requested_frequency_type ?? "daily";
            const meta = `${request.child_name} · ${getFrequencyDisplayLabel(freqType)} · ${formatMaxSubmissionsLabel(
              request.requested_max_submissions_per_period ?? 1,
              freqType,
            )}`;

            return (
              <li key={request.id} className="flex items-center gap-2 py-2 pl-3 pr-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {request.title}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    <span className="font-medium tabular-nums text-foreground">
                      {isUnpaidReward(request.requested_reward_points)
                        ? "Tanpa energi"
                        : `+${formatEnergy(request.requested_reward_points)} ⚡`}
                    </span>
                    {" · "}
                    {meta}
                  </p>
                  {request.note ? (
                    <p className="truncate text-xs italic text-muted-foreground">
                      &ldquo;{request.note}&rdquo;
                    </p>
                  ) : null}
                </div>

                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleReject(request.id)}
                  className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-border text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
                  aria-label={`Tolak pengajuan ${request.title}`}
                  title="Tolak"
                >
                  <X className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => openApproveDialog(request)}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg bg-primary px-3 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                  aria-label={`Setujui pengajuan ${request.title}`}
                >
                  <Check className="size-4" aria-hidden />
                  Setujui
                </button>
              </li>
            );
          })}
        </PaList>
      </PaSection>

      <Dialog open={approveId !== null} onOpenChange={(open) => !open && closeApproveDialog()}>
        <DialogContent className="max-w-sm rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-center text-base font-semibold">
              Setujui Pengajuan Misi
            </DialogTitle>
            <DialogDescription className="text-center text-xs">
              {selectedRequest
                ? `${selectedRequest.child_name} mengajukan: "${selectedRequest.title}"`
                : "Konfirmasi detail misi sebelum ditambahkan."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label htmlFor="approve-reward" className="text-xs font-semibold">
                Energi Reward
              </Label>
              <Input
                id="approve-reward"
                type="number"
                min={0}
                max={100}
                value={rewardPoints}
                onChange={(e) => setRewardPoints(e.target.value)}
                className="h-9 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="approve-frequency" className="text-xs font-semibold">
                  Frekuensi
                </Label>
                <select
                  id="approve-frequency"
                  value={frequencyType}
                  onChange={(e) =>
                    setFrequencyType(e.target.value as ParentFrequencyType)
                  }
                  className="flex h-9 w-full rounded-xl border border-border bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  {PARENT_FREQUENCY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="approve-max-submissions" className="text-xs font-semibold">
                  {formatMaxSubmissionsFieldLabel(frequencyType)}
                </Label>
                <Input
                  id="approve-max-submissions"
                  type="number"
                  min={1}
                  max={20}
                  value={maxSubmissionsPerPeriod}
                  onChange={(e) => setMaxSubmissionsPerPeriod(e.target.value)}
                  className="h-9 rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Kategori</Label>
              <div className="grid grid-cols-3 gap-1.5">
                {CATEGORY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    data-compact
                    onClick={() => setCategory(opt.value)}
                    className={cn(
                      "rounded-lg border p-2 text-[11px] font-semibold transition-colors cursor-pointer",
                      category === opt.value
                        ? "border-primary/40 bg-primary/5 text-primary ring-1 ring-primary/40"
                        : "border-border bg-muted/50 text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              onClick={handleApprove}
              disabled={isPending}
              className="h-10 w-full rounded-xl bg-primary font-semibold hover:bg-primary"
            >
              {isPending ? "Menyimpan..." : "Buat Misi & Setujui"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
