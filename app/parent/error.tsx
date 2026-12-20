"use client";

import { useEffect } from "react";
import { LoadErrorState } from "@/components/shared/load-error-state";

export default function ParentError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error("[parent] gagal memuat halaman", error);
  }, [error]);

  return <LoadErrorState what="halaman ini" onRetry={() => unstable_retry()} />;
}
