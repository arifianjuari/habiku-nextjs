"use client";

import Link from "next/link";
import { BookOpen, ChevronRight } from "lucide-react";
import { DynamicChildProfilesList } from "@/components/parent/parent-dynamic-views";
import { FamilyBroadcastEditor } from "@/components/parent/family-broadcast-editor";
import { LoadErrorState } from "@/components/shared/load-error-state";
import { PaEmpty } from "@/components/parent/ui/pa-ui";
import { PageLoadingSkeleton } from "@/components/shared/page-loading-skeleton";
import { useParentProfilesData } from "@/lib/hooks/use-parent-profiles-data";

type ParentProfilesPageClientProps = {
  familyId: string;
};

export function ParentProfilesPageClient({ familyId }: ParentProfilesPageClientProps) {
  const { data, isLoading, isError, isFetching, refetch } = useParentProfilesData(familyId);

  if (isLoading && !data) {
    return <PageLoadingSkeleton variant="parent" />;
  }

  if (isError && !data) {
    return (
      <LoadErrorState
        what="profil anak"
        onRetry={() => void refetch()}
        isRetrying={isFetching}
      />
    );
  }

  if (!data) {
    return (
      <PaEmpty title="Gagal memuat profil anak">Coba muat ulang halaman.</PaEmpty>
    );
  }

  return (
    <div className="space-y-3">
      <FamilyBroadcastEditor initialMessage={data.broadcastMessage} />
      <DynamicChildProfilesList
        initialChildren={data.children}
        initialArchivedChildren={data.archivedChildren}
      />

      <Link
        href="/parent/ledger"
        className="flex min-h-12 items-center gap-2.5 rounded-xl border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted/60"
      >
        <BookOpen className="size-4 text-muted-foreground" aria-hidden />
        <span className="flex-1">Buku besar energi keluarga</span>
        <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
      </Link>
    </div>
  );
}
