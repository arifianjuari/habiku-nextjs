"use client";

import { ParentPageHeaderSync } from "@/components/layout/parent-page-header-context";
import { DynamicQueueClientView } from "@/components/parent/parent-dynamic-views";
import { LoadErrorState } from "@/components/shared/load-error-state";
import { PageLoadingSkeleton } from "@/components/shared/page-loading-skeleton";
import { useParentQueueData } from "@/lib/hooks/use-parent-queue-data";

type ParentQueuePageClientProps = {
  familyId: string;
};

export function ParentQueuePageClient({ familyId }: ParentQueuePageClientProps) {
  const { data, isLoading, isError, isFetching, refetch } = useParentQueueData(familyId);

  if (isLoading && !data) {
    return <PageLoadingSkeleton variant="parent" />;
  }

  if (isError && !data) {
    return (
      <LoadErrorState
        what="antrian persetujuan"
        onRetry={() => void refetch()}
        isRetrying={isFetching}
      />
    );
  }

  if (!data) {
    return <PageLoadingSkeleton variant="parent" />;
  }

  if (data.childProfileIds.length === 0) {
    return (
      <>
        <ParentPageHeaderSync
          title="Antrean Persetujuan"
          description="Setujui bukti misi dan permintaan dari anak."
        />
        <div className="flex flex-col items-center justify-center space-y-3 rounded-xl border border-border bg-white p-8 text-center">
          <p className="text-sm font-semibold text-foreground/80">
            Belum ada anak terdaftar di keluarga Anda.
          </p>
          <p className="text-xs text-muted-foreground">
            Silakan tambahkan profil anak di menu Onboarding terlebih dahulu.
          </p>
        </div>
      </>
    );
  }

  return (
    <>
      <ParentPageHeaderSync
        title="Antrean Persetujuan"
        description="Setujui bukti misi dan permintaan dari anak."
      />
      <DynamicQueueClientView
        initialQueueItems={data.queueItems}
        familyId={familyId}
        childProfileIds={data.childProfileIds}
      />
    </>
  );
}
