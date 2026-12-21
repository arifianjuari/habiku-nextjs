"use client";

import Link from "next/link";
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  ClipboardList,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ParentDashboardActivity } from "@/lib/parent/parent-home-data";
import { isUnpaidReward } from "@/lib/energy";
import { PaChip, PaEmpty, PaList, PaSection, PaSectionLink } from "@/components/parent/ui/pa-ui";

type ParentActivityFeedProps = {
  activities: ParentDashboardActivity[];
};

function formatActivityTime(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const time = date.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (isToday) return `Hari ini, ${time}`;

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday =
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear();

  if (isYesterday) return `Kemarin, ${time}`;

  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const STATUS = {
  approved: { icon: CheckCircle2, iconClass: "text-emerald-600", verb: "menyelesaikan" },
  rejected: { icon: AlertCircle, iconClass: "text-red-600", verb: "ditolak" },
  pending: { icon: Clock, iconClass: "text-amber-600", verb: "mengirim bukti" },
} as const;

export function ParentActivityFeed({ activities }: ParentActivityFeedProps) {
  const visibleActivities = activities.slice(0, 5);
  const remaining = activities.length - visibleActivities.length;

  return (
    <PaSection
      id="parent-activity-heading"
      title="Aktivitas terkini"
      action={
        activities.length > 0 ? (
          <PaSectionLink href="/parent/queue">
            Lihat semua
            <ChevronRight className="size-3.5" aria-hidden />
          </PaSectionLink>
        ) : null
      }
    >
      {activities.length > 0 ? (
        <PaList>
          {visibleActivities.map((act) => {
            const statusKey = (
              act.status === "approved" || act.status === "rejected" ? act.status : "pending"
            ) as keyof typeof STATUS;
            const style = STATUS[statusKey];
            const StatusIcon = style.icon;
            const reward = act.task?.reward_points;

            return (
              <li key={act.id} className="flex items-center gap-3 px-3.5 py-2.5">
                <StatusIcon className={cn("size-[18px] shrink-0", style.iconClass)} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] leading-tight text-foreground">
                    <span className="font-semibold">{(act.child?.name || "Anak").split(" ")[0]}</span>{" "}
                    <span className="text-muted-foreground">{style.verb}</span>
                  </p>
                  <p className="truncate text-[13px] leading-snug text-foreground">
                    {act.task?.title || "Misi"}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  {statusKey === "pending" ? (
                    <PaChip tone="amber">Perlu ditinjau</PaChip>
                  ) : statusKey === "rejected" ? (
                    <PaChip tone="red">Ditolak</PaChip>
                  ) : isUnpaidReward(reward) ? (
                    <PaChip tone="emerald">Selesai</PaChip>
                  ) : (
                    <span className="text-[13px] font-medium tabular-nums text-emerald-700">
                      +{reward} ⚡
                    </span>
                  )}
                  <time
                    dateTime={act.completed_at}
                    className="mt-0.5 block text-[11px] text-muted-foreground"
                    suppressHydrationWarning
                  >
                    {formatActivityTime(act.completed_at)}
                  </time>
                </div>
              </li>
            );
          })}
          {remaining > 0 ? (
            <li>
              <Link
                href="/parent/queue"
                className="flex min-h-11 items-center justify-center gap-1 text-[13px] font-medium text-primary hover:bg-muted/60"
              >
                {remaining} aktivitas lainnya
                <ChevronRight className="size-3.5" aria-hidden />
              </Link>
            </li>
          ) : null}
        </PaList>
      ) : (
        <PaEmpty
          icon={<ClipboardList className="size-5" aria-hidden />}
          title="Belum ada aktivitas"
        >
          Setelah anak mengirim bukti misi, daftarnya muncul di sini.
        </PaEmpty>
      )}
    </PaSection>
  );
}
