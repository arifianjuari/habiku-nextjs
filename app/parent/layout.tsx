import type { Metadata } from "next";
import { ParentBottomNavSlot } from "@/components/layout/parent-bottom-nav-slot";
import { ParentHeaderBar } from "@/components/layout/parent-header-bar";
import { ParentPageHeaderProvider } from "@/components/layout/parent-page-header-context";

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
      <div className="flex h-dvh max-h-dvh flex-col overflow-hidden bg-white">
        <ParentHeaderBar />
        <div className="mx-auto min-h-0 w-full max-w-lg flex-1 overflow-y-auto px-4 py-4">
          {children}
        </div>
        <ParentBottomNavSlot />
      </div>
    </ParentPageHeaderProvider>
  );
}
