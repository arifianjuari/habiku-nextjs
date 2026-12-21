"use client";

import { useState, useTransition, useEffect, type ChangeEvent, type FormEvent } from "react";
import { PaActionBar } from "@/components/parent/ui/pa-action-bar";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  PlusCircle,
  Pencil,
  Trash2,
  BookOpen,
  GraduationCap,
  Sparkles,
  Activity,
  HelpCircle,
  Calendar,
  Plus,
  Star,
  Gift,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChildAvatar } from "@/components/shared/child-avatar";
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
  createTask,
  updateTask,
  toggleTaskStatus,
  deleteTask,
  setChildFeaturedTaskAction,
} from "@/app/parent/tasks/actions";
import { ParentPageHeaderSync } from "@/components/layout/parent-page-header-context";
import { cn } from "@/lib/utils";
import { formatEnergy } from "@/lib/energy/format-energy";
import { PaEmpty, PaSwitch } from "@/components/parent/ui/pa-ui";
import { IncidentalRewardDialog } from "@/components/parent/incidental-reward-dialog";
import { TaskRequestsPanel } from "@/components/parent/task-requests-panel";
import type { PendingTaskRequest } from "@/lib/parent/fetch-family-page-data";
import { useParentListCache } from "@/lib/hooks/use-parent-list-cache";
import { parentQueryKeys } from "@/lib/parent/query-keys";
import type { ChildProfile, Goal, Task } from "@/types/database";
import {
  formatMaxSubmissionsFieldLabel,
  formatMaxSubmissionsLabel,
  getFrequencyDisplayLabel,
  normalizeFrequencyForParentForm,
  PARENT_FREQUENCY_OPTIONS,
  type ParentFrequencyType,
} from "@/lib/tasks/mission-frequency";
import { isUnpaidReward } from "@/lib/energy";

interface TasksClientViewProps {
  children: ChildProfile[];
  initialTasks: Task[];
  goalsByProfile: Record<string, Goal[]>;
  initialPendingRequests?: PendingTaskRequest[];
}

const CATEGORY_STYLES = {
  ibadah: {
    bg: "bg-primary/5 hover:bg-primary/5 border-border",
    iconBg: "bg-primary",
    text: "text-primary",
    label: "Ibadah",
    icon: BookOpen,
  },
  belajar: {
    bg: "bg-blue-50/50 hover:bg-blue-50/80 border-blue-100",
    iconBg: "bg-blue-500",
    text: "text-blue-700",
    label: "Belajar",
    icon: GraduationCap,
  },
  kebersihan: {
    bg: "bg-emerald-50/50 hover:bg-emerald-50/80 border-emerald-100",
    iconBg: "bg-emerald-500",
    text: "text-emerald-700",
    label: "Kebersihan",
    icon: Sparkles,
  },
  olahraga: {
    bg: "bg-amber-50/50 hover:bg-amber-50/80 border-amber-100",
    iconBg: "bg-amber-500",
    text: "text-amber-700",
    label: "Olahraga",
    icon: Activity,
  },
  lainnya: {
    bg: "bg-muted/50 hover:bg-muted/50 border-border",
    iconBg: "bg-muted-foreground",
    text: "text-foreground/80",
    label: "Lainnya",
    icon: HelpCircle,
  },
};

function TaskActiveSwitch({
  active,
  onToggle,
}: {
  active: boolean;
  onToggle: () => void;
}) {
  return (
    <PaSwitch
      checked={active}
      onCheckedChange={onToggle}
      aria-label={active ? "Nonaktifkan misi" : "Aktifkan misi"}
    />
  );
}

export function TasksClientView({
  children,
  initialTasks,
  goalsByProfile,
  initialPendingRequests = [],
}: TasksClientViewProps) {
  const familyId = children[0]?.family_id ?? "default";
  const [activeChildId, setActiveChildId] = useState<string>(
    children[0]?.id || ""
  );
  const [tasks, setTasks] = useParentListCache<Task[]>(
    parentQueryKeys.tasks(familyId),
    initialTasks,
  );
  const [pendingRequests, setPendingRequests] = useParentListCache<PendingTaskRequest[]>(
    [...parentQueryKeys.tasks(familyId), "pending-requests"],
    initialPendingRequests,
  );
  const [profiles, setProfiles] = useState<ChildProfile[]>(children);
  const [isOpen, setIsOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<keyof typeof CATEGORY_STYLES>("lainnya");
  const [rewardPoints, setRewardPoints] = useState("10");
  const [frequencyType, setFrequencyType] = useState<ParentFrequencyType>("daily");
  const [maxSubmissionsPerPeriod, setMaxSubmissionsPerPeriod] = useState("1");
  const [formError, setFormError] = useState<string | null>(null);
  const [rewardOpen, setRewardOpen] = useState(false);

  const isEditMode = editingTaskId !== null;

  const resetForm = () => {
    setEditingTaskId(null);
    setTitle("");
    setCategory("lainnya");
    setRewardPoints("10");
    setFrequencyType("daily");
    setMaxSubmissionsPerPeriod("1");
    setFormError(null);
  };

  const openCreateDialog = () => {
    resetForm();
    setIsOpen(true);
  };

  const openEditDialog = (task: Task) => {
    setEditingTaskId(task.id);
    setTitle(task.title);
    setCategory(
      (task.category in CATEGORY_STYLES ? task.category : "lainnya") as keyof typeof CATEGORY_STYLES,
    );
    setRewardPoints(String(task.reward_points));
    setFrequencyType(normalizeFrequencyForParentForm(task.frequency_type));
    setMaxSubmissionsPerPeriod(String(task.max_submissions_per_period));
    setFormError(null);
    setIsOpen(true);
  };

  const handleDialogOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      resetForm();
    }
  };

  useEffect(() => {
    setProfiles(children);
  }, [children]);

  useEffect(() => {
    setPendingRequests(initialPendingRequests);
  }, [initialPendingRequests]);

  const handleTaskCreatedFromRequest = (task: Task) => {
    setTasks((prev) => [task, ...prev]);
  };

  const activeChild = profiles.find((c) => c.id === activeChildId);
  const childTasks = tasks.filter((t) => t.profile_id === activeChildId);

  const handleToggleFeatured = (taskId: string, isCurrentlyFeatured: boolean) => {
    if (!activeChildId) return;

    const targetTaskId = isCurrentlyFeatured ? null : taskId;

    // Optimistically update local profile state
    setProfiles((prev) =>
      prev.map((c) =>
        c.id === activeChildId ? { ...c, featured_task_id: targetTaskId } : c
      )
    );

    startTransition(async () => {
      const res = await setChildFeaturedTaskAction(activeChildId, targetTaskId);
      if (res?.error) {
        // Rollback
        setProfiles(children);
        toast.error(res.error);
      } else {
        toast.success(
          isCurrentlyFeatured
            ? "Misi sorotan berhasil dilepas."
            : "Misi berhasil disematkan sebagai Sorotan Utama! 🌟"
        );
      }
    });
  };

  const handleSubmitTask = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const formData = new FormData();
    formData.set("title", title);
    formData.set("category", category);
    formData.set("rewardPoints", rewardPoints);
    formData.set("frequencyType", frequencyType);
    formData.set("maxSubmissionsPerPeriod", maxSubmissionsPerPeriod);

    startTransition(async () => {
      if (isEditMode && editingTaskId) {
        formData.set("taskId", editingTaskId);
        const res = await updateTask(null, formData);
        if (res?.error) {
          setFormError(res.error);
          toast.error(res.error);
        } else if (res?.success && res.task) {
          setTasks((prev) =>
            prev.map((t) => (t.id === editingTaskId ? (res.task as Task) : t)),
          );
          toast.success("Misi berhasil diperbarui.");
          setIsOpen(false);
          resetForm();
        }
        return;
      }

      formData.set("childId", activeChildId);
      const res = await createTask(null, formData);
      if (res?.error) {
        setFormError(res.error);
        toast.error(res.error);
      } else if (res?.success && res.task) {
        setTasks((prev) => [res.task as Task, ...prev]);
        toast.success("Misi harian berhasil ditambahkan! 🌟");
        setIsOpen(false);
        resetForm();
      }
    });
  };

  const handleToggleActive = (taskId: string, currentStatus: boolean) => {
    // Optimistic UI update
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, is_active: !currentStatus } : t))
    );

    startTransition(async () => {
      const res = await toggleTaskStatus(taskId, currentStatus);
      if (res?.error) {
        // Rollback on error
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, is_active: currentStatus } : t))
        );
        toast.error(res.error);
      } else {
        toast.success(
          currentStatus
            ? "Misi dinonaktifkan sementara."
            : "Misi diaktifkan kembali! 🔥"
        );
      }
    });
  };

  const handleDelete = (taskId: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus misi ini secara permanen?")) {
      return;
    }

    const previousTasks = [...tasks];
    // Optimistic UI update
    setTasks((prev) => prev.filter((t) => t.id !== taskId));

    startTransition(async () => {
      const res = await deleteTask(taskId);
      if (res?.error) {
        // Rollback
        setTasks(previousTasks);
        toast.error(res.error);
      } else {
        toast.success("Misi berhasil dihapus.");
      }
    });
  };

  return (
    <>
    <Dialog open={isOpen} onOpenChange={handleDialogOpenChange}>
      <div className="space-y-3 pb-12">
        <ParentPageHeaderSync
          title={`Daftar Misi ${activeChild?.name ?? ""}`.trim()}
          description="Kelola misi rutin, energi, dan frekuensi tugas harian."
        />

        <TaskRequestsPanel
          requests={pendingRequests}
          onRequestsChange={setPendingRequests}
          onTaskCreated={handleTaskCreatedFromRequest}
        />

        <ChildTabSelector
          profiles={profiles}
          activeChildId={activeChildId}
          onActiveChildIdChange={setActiveChildId}
        />

        {/* Daftar Misi */}
        <AnimatePresence mode="wait">
          {childTasks.length === 0 ? (
            <PaEmpty
              title="Belum ada misi"
              icon={<Calendar className="size-5" aria-hidden />}
            >
              Buat misi pertama untuk {activeChild?.name} agar bisa mengumpulkan energi.
            </PaEmpty>
          ) : (
            <motion.ul
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card"
            >
              {childTasks.map((task) => {
                const style = CATEGORY_STYLES[task.category] || CATEGORY_STYLES.lainnya;
                const Icon = style.icon;
                const isFeatured =
                  activeChild?.featured_task_id === task.id && task.is_active;

                return (
                  <motion.li
                    key={task.id}
                    layout
                    className={cn("flex items-center gap-1 pr-1", !task.is_active && "bg-muted/40")}
                  >
                    <button
                      type="button"
                      onClick={() => openEditDialog(task)}
                      className="flex min-h-14 min-w-0 flex-1 items-start gap-2.5 py-2.5 pl-3 text-left transition-colors hover:bg-muted/50 cursor-pointer"
                      aria-label={`Edit misi ${task.title}`}
                    >
                      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            "text-sm font-medium leading-snug break-words [overflow-wrap:anywhere]",
                            task.is_active
                              ? "text-foreground"
                              : "text-muted-foreground line-through",
                          )}
                        >
                          {isFeatured ? (
                            <Star
                              className="mr-1 inline size-3.5 -translate-y-px fill-amber-400 text-amber-500"
                              aria-label="Sorotan"
                            />
                          ) : null}
                          {task.title}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          <span className="font-medium tabular-nums text-foreground">
                            {isUnpaidReward(task.reward_points)
                              ? "Tanpa energi"
                              : `+${formatEnergy(task.reward_points)} ⚡`}
                          </span>
                          {" · "}
                          {style.label}
                          {" · "}
                          {getFrequencyDisplayLabel(task.frequency_type)}
                          {" · "}
                          {formatMaxSubmissionsLabel(
                            task.max_submissions_per_period,
                            task.frequency_type,
                          )}
                        </p>
                      </div>
                    </button>

                    {task.is_active ? (
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(task.id, isFeatured)}
                        className={cn(
                          "flex size-11 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer hover:bg-muted",
                          isFeatured ? "text-amber-500" : "text-muted-foreground/70",
                        )}
                        title={isFeatured ? "Lepas Sorotan" : "Jadikan Sorotan"}
                        aria-label={isFeatured ? "Lepas sorotan" : "Jadikan sorotan"}
                        aria-pressed={isFeatured}
                      >
                        <Star
                          className={cn("size-4", isFeatured && "fill-amber-400")}
                          aria-hidden
                        />
                      </button>
                    ) : null}

                    <TaskActiveSwitch
                      active={task.is_active}
                      onToggle={() => handleToggleActive(task.id, task.is_active)}
                    />

                    <button
                      type="button"
                      onClick={() => handleDelete(task.id)}
                      className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground/70 transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      title="Hapus Misi"
                      aria-label="Hapus misi"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </motion.li>
                );
              })}
            </motion.ul>
          )}
        </AnimatePresence>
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
            Tambah Misi
          </button>
      </PaActionBar>

      <DialogContent className="max-w-sm rounded-xl border border-border bg-white">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-center flex items-center justify-center gap-2 text-foreground">
            {isEditMode ? (
              <>
                <Pencil className="h-5 w-5 text-primary" />
                Edit Misi
              </>
            ) : (
              <>
                <PlusCircle className="h-5 w-5 text-primary" />
                Misi Baru untuk {activeChild?.name}
              </>
            )}
          </DialogTitle>
          <DialogDescription className="text-center text-xs text-muted-foreground">
            {isEditMode
              ? "Ubah nama, energi, frekuensi, batas pengerjaan, atau kategori misi."
              : "Buat misi rutin baru yang mendidik dan seru."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmitTask} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="title" className="text-xs font-semibold text-foreground">Nama Misi</Label>
                <Input
                  id="title"
                  placeholder="Misal: Merapikan Kasur, Shalat Subuh"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-9 rounded-xl border-border bg-white text-sm focus-visible:ring-primary/40"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="rewardPoints" className="text-xs font-semibold text-foreground">Energi ⚡</Label>
                  <Input
                    id="rewardPoints"
                    type="number"
                    min="0"
                    value={rewardPoints}
                    onChange={(e) => setRewardPoints(e.target.value)}
                    className="h-9 rounded-xl border-border bg-white text-sm focus-visible:ring-primary/40"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="frequencyType" className="text-xs font-semibold text-foreground">Frekuensi</Label>
                  <select
                    id="frequencyType"
                    value={frequencyType}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                      setFrequencyType(e.target.value as ParentFrequencyType)
                    }
                    className="flex h-9 w-full rounded-xl border border-border bg-white px-3 text-sm ring-offset-background focus:border-transparent focus:outline-none focus:ring-2 focus:ring-primary/40"
                  >
                    {PARENT_FREQUENCY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="maxSubmissionsPerPeriod" className="text-xs font-semibold text-foreground">
                  {formatMaxSubmissionsFieldLabel(frequencyType)}
                </Label>
                <Input
                  id="maxSubmissionsPerPeriod"
                  type="number"
                  min="1"
                  max="20"
                  value={maxSubmissionsPerPeriod}
                  onChange={(e) => setMaxSubmissionsPerPeriod(e.target.value)}
                  className="h-9 rounded-xl border-border bg-white text-sm focus-visible:ring-primary/40"
                  required
                />
                <p className="text-[11px] text-muted-foreground">
                  Berapa kali anak boleh mengerjakan misi ini dalam satu{" "}
                  {frequencyType === "weekly" ? "minggu" : "hari"}.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">Kategori Misi</Label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(Object.keys(CATEGORY_STYLES) as Array<keyof typeof CATEGORY_STYLES>).map((cat) => {
                    const style = CATEGORY_STYLES[cat];
                    const isSelected = category === cat;
                    const Icon = style.icon;
                    return (
                      <button
                        key={cat}
                        type="button"
                        data-compact
                        onClick={() => setCategory(cat)}
                        className={cn(
                          "flex flex-col items-center justify-center rounded-lg border p-2 transition-all cursor-pointer",
                          isSelected
                            ? `${style.bg} border-primary/40 font-semibold ring-1 ring-primary/40`
                            : "border-border bg-muted/50 text-muted-foreground hover:bg-muted",
                        )}
                      >
                        <Icon className={cn("mb-0.5 h-4 w-4", isSelected ? style.text : "text-muted-foreground")} />
                        <span className="text-[11px] capitalize leading-none">{style.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <p className="text-xs font-semibold text-red-600 text-center bg-red-50 p-2.5 rounded-lg border border-red-100" role="alert">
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
                  : "Simpan Misi Baru"}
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
      onActiveChildIdChange={setActiveChildId}
    />
    </>
  );
}
