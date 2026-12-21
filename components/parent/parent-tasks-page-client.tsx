"use client";

import { DynamicTasksClientView } from "@/components/parent/parent-dynamic-views";
import { LoadErrorState } from "@/components/shared/load-error-state";
import { PageLoadingSkeleton } from "@/components/shared/page-loading-skeleton";
import { useParentTasksData } from "@/lib/hooks/use-parent-tasks-data";

type ParentTasksPageClientProps = {
  familyId: string;
};

export function ParentTasksPageClient({ familyId }: ParentTasksPageClientProps) {
  const { data, isLoading, isError, isFetching, refetch } = useParentTasksData(familyId);

  if (isLoading && !data) {
    return <PageLoadingSkeleton variant="parent" />;
  }

  if (isError && !data) {
    return (
      <LoadErrorState
        what="data Misi"
        onRetry={() => void refetch()}
        isRetrying={isFetching}
      />
    );
  }

  if (!data || data.children.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center space-y-3 rounded-xl border border-border bg-white p-8 text-center">
        <p className="text-sm font-semibold text-foreground/80">
          Belum ada anak terdaftar di keluarga Anda.
        </p>
        <p className="text-xs text-muted-foreground">
          Silakan tambahkan profil anak di menu Onboarding atau Pengaturan terlebih dahulu.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <DynamicTasksClientView
        children={data.children}
        initialTasks={data.tasks}
        goalsByProfile={data.goalsByProfile}
        initialPendingRequests={data.pendingTaskRequests}
      />
    </div>
  );
}
