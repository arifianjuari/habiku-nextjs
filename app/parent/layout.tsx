import type { Metadata } from "next";
import { ParentBottomNavSlot } from "@/components/layout/parent-bottom-nav-slot";
import { ParentHeaderBar } from "@/components/layout/parent-header-bar";
import { ParentPageHeaderProvider } from "@/components/layout/parent-page-header-context";
import { PA_ACTION_BAR_SLOT_ID } from "@/components/parent/ui/pa-action-bar-slot";
import { parentFont } from "@/lib/fonts/parent-font";
import { cn } from "@/lib/utils";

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
      <div
        className={cn(
          "parent-shell flex min-h-dvh justify-center bg-[#F1EDE4] md:items-center md:bg-[#E7E0D2] md:py-6",
          parentFont.variable,
        )}
      >
        <div className="flex h-dvh max-h-dvh w-full max-w-[420px] flex-col overflow-hidden bg-[#F1EDE4] text-[14px] text-[#323330] md:h-[min(calc(100dvh-3rem),900px)] md:rounded-[26px] md:border md:border-[#D9D0BF] md:shadow-[0_10px_30px_rgba(50,51,48,0.12)]">
          <ParentHeaderBar />
          <div className="mx-auto min-h-0 w-full flex-1 overflow-x-hidden overflow-y-auto px-[14px] pb-[18px] pt-[14px]">
            {children}
          </div>
          <div
            id={PA_ACTION_BAR_SLOT_ID}
            className="shrink-0 border-t border-[#D9D0BF] bg-[#FBF9F4] empty:hidden"
          />
          <ParentBottomNavSlot />
        </div>
      </div>
    </ParentPageHeaderProvider>
  );
}
