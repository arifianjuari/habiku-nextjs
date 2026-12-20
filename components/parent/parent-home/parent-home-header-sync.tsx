"use client";

import { ParentPageHeaderSync } from "@/components/layout/parent-page-header-context";
import { getParentTimeGreeting } from "@/lib/parent/parent-greeting";

type ParentHomeHeaderSyncProps = {
  displayName: string;
};

export function ParentHomeHeaderSync({ displayName }: ParentHomeHeaderSyncProps) {
  return (
    <ParentPageHeaderSync
      title={displayName}
      timeGreeting={getParentTimeGreeting()}
    />
  );
}
