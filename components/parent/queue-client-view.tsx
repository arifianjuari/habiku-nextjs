"use client";

import { useState, useTransition, useEffect, useMemo } from "react";
import { toast } from "sonner";
import {
  Check,
  X,
  FileText,
  AlertTriangle,
  Clock,
  Sparkles,
  BookOpen,
  GraduationCap,
  Activity,
  HelpCircle,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ChildAvatar } from "@/components/shared/child-avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { approveTaskHistoryAction, rejectTaskHistoryAction } from "@/app/parent/queue/actions";
import { formatEnergyReward, isUnpaidReward } from "@/lib/energy";
import { ParentPageHeaderSync } from "@/components/layout/parent-page-header-context";
import { SupabaseImage } from "@/components/shared/supabase-image";
import { useParentListCache } from "@/lib/hooks/use-parent-list-cache";
import { useFamilyRealtime } from "@/lib/hooks/use-family-realtime";
import { usePrefetchChildAvatarUrls } from "@/lib/hooks/use-prefetch-child-avatar-urls";
import { parentQueryKeys } from "@/lib/parent/query-keys";
import { resolveHomeCardAccent } from "@/lib/child/resolve-home-card-accent";
import { formatEnergy } from "@/lib/energy/format-energy";
import { PaEmpty } from "@/components/parent/ui/pa-ui";
import type { ChildProfile, Goal, Task } from "@/types/database";

interface QueueItem {
  id: string;
  task_id: string;
  profile_id: string;
  notes: string | null;
  evidence_url: string | null;
  completed_at: string;
  child: ChildProfile;
  task: Task;
  childGoals: Goal[];
}

interface QueueClientViewProps {
  initialQueueItems: QueueItem[];
  familyId: string;
  childProfileIds: string[];
}

function stripLegacyAiTags(rawNotes: string | null): string | null {
  if (!rawNotes) return null;

  const startTag = "[AI_VERIFICATION_JSON_START]";
  const endTag = "[AI_VERIFICATION_JSON_END]";
  const startIndex = rawNotes.indexOf(startTag);
  const endIndex = rawNotes.indexOf(endTag);

  if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
    const stripped = rawNotes
      .replace(rawNotes.substring(startIndex, endIndex + endTag.length), "")
      .trim();
    return stripped || null;
  }

  return rawNotes;
}

const CATEGORY_STYLES = {
  ibadah: {
    iconBg: "bg-primary",
    label: "Ibadah",
    icon: BookOpen,
  },
  belajar: {
    iconBg: "bg-blue-500",
    label: "Belajar",
    icon: GraduationCap,
  },
  kebersihan: {
    iconBg: "bg-emerald-500",
    label: "Kebersihan",
    icon: Sparkles,
  },
  olahraga: {
    iconBg: "bg-amber-500",
    label: "Olahraga",
    icon: Activity,
  },
  lainnya: {
    iconBg: "bg-muted-foreground",
    label: "Lainnya",
    icon: HelpCircle,
  },
} as const;

function formatQueueTime(timeString: string): string {
  try {
    const date = new Date(timeString);
    return (
      date.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      }) + " WIB"
    );
  } catch {
    return "Waktu tidak valid";
  }
}

type QueueMissionCardProps = {
  item: QueueItem;
  isPending: boolean;
  onReject: () => void;
  onApprove: () => void;
  onPreviewEvidence: (url: string) => void;
};

function QueueMissionCard({
  item,
  isPending,
  onReject,
  onApprove,
  onPreviewEvidence,
}: QueueMissionCardProps) {
  const style = CATEGORY_STYLES[item.task.category as keyof typeof CATEGORY_STYLES] ?? CATEGORY_STYLES.lainnya;
  const Icon = style.icon;
  const isUnpaid = isUnpaidReward(item.task.reward_points);
  const accentColor = resolveHomeCardAccent(item.child.home_card_accent, {
    gender: item.child.gender,
  });
  const childNotes = stripLegacyAiTags(item.notes);

  return (
    <article className="flex w-full min-w-0 flex-col rounded-xl border border-border bg-card">
      <div className="flex items-center gap-2.5 px-3 pt-3">
        <ChildAvatar
          name={item.child.name}
          avatarUrl={item.child.avatar_url}
          avatarPreference={item.child.avatar_preference}
          avatarEmoji={item.child.avatar_emoji}
          accentColor={accentColor}
          className="size-8 shrink-0 rounded-lg"
          fallbackSizeClass="text-xs"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-foreground">
            {item.child.name}
          </p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3 shrink-0" aria-hidden />
            {formatQueueTime(item.completed_at)}
          </p>
        </div>
        <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
          {isUnpaid ? (
            <span className="text-xs font-medium text-muted-foreground">Tanpa energi</span>
          ) : (
            <>+{formatEnergy(item.task.reward_points)} ⚡</>
          )}
        </span>
      </div>

      <div className="space-y-2 px-3 py-2.5">
        <div className="flex items-start gap-2">
          <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium leading-snug text-foreground text-pretty">
              {item.task.title}
            </p>
            <p className="text-xs text-muted-foreground">{style.label}</p>
          </div>
        </div>

        {(childNotes || item.evidence_url) && (
          <div className="flex gap-2">
            {item.evidence_url ? (
              <button
                type="button"
                onClick={() => onPreviewEvidence(item.evidence_url!)}
                className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-border bg-muted"
                aria-label="Lihat bukti foto"
              >
                <SupabaseImage
                  src={item.evidence_url}
                  alt="Bukti misi"
                  fill
                  className="object-cover"
                  sizes="56px"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                  <Eye className="size-4 text-white" aria-hidden />
                </span>
              </button>
            ) : null}
            {childNotes ? (
              <div className="flex min-w-0 flex-1 gap-1.5 rounded-lg bg-muted/60 px-2.5 py-2">
                <FileText className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                <p className="line-clamp-3 text-xs italic leading-snug text-foreground/80">
                  &ldquo;{childNotes}&rdquo;
                </p>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-border px-3 py-2.5">
        <button
          type="button"
          disabled={isPending}
          onClick={onReject}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-border bg-card text-sm font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
        >
          <X className="size-4" aria-hidden />
          Tolak
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={onApprove}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          <Check className="size-4" aria-hidden />
          Setujui
        </button>
      </div>
    </article>
  );
}

export function QueueClientView({
  initialQueueItems,
  familyId,
  childProfileIds,
}: QueueClientViewProps) {
  const [items, setItems] = useParentListCache<QueueItem[]>(
    parentQueryKeys.queue(familyId),
    initialQueueItems,
  );
  const [isPending, startTransition] = useTransition();
  const [rejectingItemId, setRejectingItemId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectionError, setRejectionError] = useState<string | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const avatarPaths = useMemo(
    () => items.map((item) => item.child.avatar_url),
    [items],
  );
  usePrefetchChildAvatarUrls(avatarPaths);

  useEffect(() => {
    setItems(initialQueueItems);
  }, [initialQueueItems, setItems]);

  useFamilyRealtime({
    familyId,
    childProfileIds,
    accountId: null,
  });

  const handleApprove = (itemId: string) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;

    // Konsep v2 · K3: energi selalu masuk dompet; tidak ada pilihan target.
    const isUnpaid = isUnpaidReward(item.task.reward_points);

    setItems((prev) => prev.filter((i) => i.id !== itemId));

    startTransition(async () => {
      const res = await approveTaskHistoryAction(itemId, null);
      if (res?.error) {
        toast.error(res.error);
        setItems((prev) => [...prev, item]);
      } else {
        toast.success(
          isUnpaid
            ? "Misi disetujui!"
            : `Misi disetujui! ${formatEnergyReward(item.task.reward_points)} masuk dompet anak.`,
        );
      }
    });
  };

  const handleRejectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingItemId) return;
    if (!rejectionReason.trim()) {
      setRejectionError("Alasan penolakan wajib diisi.");
      return;
    }

    const itemId = rejectingItemId;
    const item = items.find((i) => i.id === itemId);
    setItems((prev) => prev.filter((i) => i.id !== itemId));
    setRejectingItemId(null);

    startTransition(async () => {
      const res = await rejectTaskHistoryAction(itemId, rejectionReason);
      if (res?.error) {
        toast.error(res.error);
        if (item) setItems((prev) => [...prev, item]);
      } else {
        toast.success("Misi ditolak. Anak akan mendapatkan notifikasi revisi.");
      }
      setRejectionReason("");
      setRejectionError(null);
    });
  };

  return (
    <div className="min-w-0 space-y-3 overflow-x-hidden pb-2">
      <ParentPageHeaderSync
        title={`Persetujuan Misi (${items.length})`}
        description="Energi yang disetujui masuk ke dompet anak."
        backHref="/parent"
        backLabel="Kembali ke beranda"
      />

      {items.length === 0 ? (
        <PaEmpty title="Antrean bersih" icon={<Check className="size-5" aria-hidden />}>
          Semua misi anak sudah ditinjau.
        </PaEmpty>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {items.map((item) => (
            <li key={item.id} className="min-w-0">
              <QueueMissionCard
                item={item}
                isPending={isPending}
                onReject={() => {
                  setRejectingItemId(item.id);
                  setRejectionReason("");
                  setRejectionError(null);
                }}
                onApprove={() => handleApprove(item.id)}
                onPreviewEvidence={setPreviewImageUrl}
              />
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={rejectingItemId !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRejectingItemId(null);
            setRejectionReason("");
            setRejectionError(null);
          }
        }}
      >
        <DialogContent className="max-w-[calc(100%-2rem)] rounded-xl border border-red-100 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-center gap-2 text-center text-base font-semibold text-red-700">
              <AlertTriangle className="size-4" aria-hidden />
              Tolak pengajuan misi
            </DialogTitle>
            <DialogDescription className="text-center text-sm text-muted-foreground">
              Berikan saran koreksi atau alasan mengapa tugas perlu direvisi.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRejectSubmit} className="space-y-4 pt-1">
            <div className="space-y-1.5">
              <Label htmlFor="rejectionReason" className="text-sm font-semibold">
                Saran revisi
              </Label>
              <textarea
                id="rejectionReason"
                rows={4}
                placeholder="Misal: Bukti fotonya kurang jelas, tolong foto ulang ya..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="flex w-full rounded-xl border border-border bg-background p-3 text-sm placeholder:text-muted-foreground focus:border-transparent focus:outline-none focus:ring-2 focus:ring-red-500"
                required
              />
            </div>

            {rejectionError ? (
              <p
                className="rounded-xl border border-red-100 bg-red-50 p-2 text-center text-sm font-semibold text-red-700"
                role="alert"
              >
                {rejectionError}
              </p>
            ) : null}

            <DialogFooter className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectingItemId(null)}
                className="h-11 rounded-xl"
              >
                Kembali
              </Button>
              <Button type="submit" className="h-11 rounded-xl bg-red-600 font-semibold text-white hover:bg-red-700">
                Kirim tolak
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={previewImageUrl !== null}
        onOpenChange={(open) => {
          if (!open) setPreviewImageUrl(null);
        }}
      >
        <DialogContent className="max-w-[calc(100%-1rem)] gap-3 rounded-xl p-2 sm:max-w-md">
          {previewImageUrl ? (
            <div className="relative aspect-[3/4] max-h-[70vh] w-full overflow-hidden rounded-xl bg-foreground">
              <SupabaseImage
                src={previewImageUrl}
                alt="Bukti misi"
                fill
                className="object-contain"
                sizes="100vw"
                priority
              />
            </div>
          ) : null}
          <Button
            type="button"
            onClick={() => setPreviewImageUrl(null)}
            className="h-11 w-full rounded-xl bg-foreground font-semibold text-white hover:bg-foreground"
          >
            Tutup bukti
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
