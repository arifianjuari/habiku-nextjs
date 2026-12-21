"use client";

import { TargetsPageRoot } from "@/components/parent/targets-page-root";
import { LoadErrorState } from "@/components/shared/load-error-state";
import { PageLoadingSkeleton } from "@/components/shared/page-loading-skeleton";
import { useParentTargetsData } from "@/lib/hooks/use-parent-targets-data";

type ParentTargetsPageClientProps = {
  familyId: string;
};

export function ParentTargetsPageClient({ familyId }: ParentTargetsPageClientProps) {
  const { data, isLoading, isError, isFetching, refetch } = useParentTargetsData(familyId);

  if (isLoading && !data) {
    return <PageLoadingSkeleton variant="parent" />;
  }

  if (isError && !data) {
    return (
      <LoadErrorState
        what="data Target"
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
      <TargetsPageRoot children={data.children} initialGoals={data.goals} />
    </div>
  );
}
