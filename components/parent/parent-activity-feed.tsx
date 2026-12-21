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
import { PaChip, PaEmpty, PaSection, PaSectionLink } from "@/components/parent/ui/pa-ui";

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
  approved: {
    icon: CheckCircle2,
    iconClass: "text-[#4F6844]",
    verb: "menyelesaikan",
    border: "#637B54",
  },
  rejected: {
    icon: AlertCircle,
    iconClass: "text-[#8E4B3A]",
    verb: "ditolak",
    border: "#8E4B3A",
  },
  pending: {
    icon: Clock,
    iconClass: "text-[#8E4B3A]",
    verb: "mengirim bukti",
    border: "#AB8B65",
  },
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
        <ul className="space-y-2" aria-label="Aktivitas terbaru">
          {visibleActivities.map((act) => {
            const statusKey = (
              act.status === "approved" || act.status === "rejected" ? act.status : "pending"
            ) as keyof typeof STATUS;
            const style = STATUS[statusKey];
            const StatusIcon = style.icon;
            const reward = act.task?.reward_points;

            return (
              <li
                key={act.id}
                className="flex items-center gap-3 rounded-2xl border border-[#D9D0BF] bg-[#FBF9F4] px-3.5 py-2.5"
                style={{ borderLeftWidth: 4, borderLeftColor: style.border }}
              >
                <StatusIcon className={cn("size-[18px] shrink-0", style.iconClass)} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] leading-tight text-[#323330]">
                    <span className="font-bold">{(act.child?.name || "Anak").split(" ")[0]}</span>{" "}
                    <span className="text-[#6E6A60]">{style.verb}</span>
                  </p>
                  <p className="truncate text-[13.5px] leading-snug text-[#323330]">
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
                    <span className="text-[13px] font-semibold tabular-nums text-[#4F6844]">
                      +{reward} ⚡
                    </span>
                  )}
                  <time
                    dateTime={act.completed_at}
                    className="mt-0.5 block text-[11px] text-[#6E6A60]"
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
                className="flex min-h-11 items-center justify-center gap-1 rounded-2xl border border-[#C6B29A] text-[13px] font-semibold text-[#323330] hover:bg-[#E7E0D2]"
              >
                {remaining} aktivitas lainnya
                <ChevronRight className="size-3.5" aria-hidden />
              </Link>
            </li>
          ) : null}
        </ul>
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
