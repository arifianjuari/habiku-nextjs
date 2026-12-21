import type { Metadata } from "next";
import { ParentBottomNavSlot } from "@/components/layout/parent-bottom-nav-slot";
import { ParentHeaderBar } from "@/components/layout/parent-header-bar";
import { ParentPageHeaderProvider } from "@/components/layout/parent-page-header-context";
import { PA_ACTION_BAR_SLOT_ID } from "@/components/parent/ui/pa-action-bar-slot";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ParentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ParentPageHeaderProvider>
      <div className="flex h-dvh max-h-dvh flex-col overflow-hidden bg-[#F5F6F5] text-[15px] [--font-heading:var(--font-sans)]">
        <ParentHeaderBar />
        <div className="mx-auto min-h-0 w-full max-w-lg flex-1 overflow-y-auto px-3 pb-4 pt-3">
          {children}
        </div>
        <div
          id={PA_ACTION_BAR_SLOT_ID}
          className="shrink-0 border-t border-border bg-white empty:hidden"
        />
        <ParentBottomNavSlot />
      </div>
    </ParentPageHeaderProvider>
  );
}
