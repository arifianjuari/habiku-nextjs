"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ParentProfileMenu } from "@/components/layout/parent-profile-menu";
import { useParentPageHeader } from "@/components/layout/parent-page-header-context";

export function ParentHeaderBar() {
  const { pageHeader } = useParentPageHeader();
  const eyebrow =
    pageHeader?.eyebrow ??
    pageHeader?.timeGreeting ??
    (pageHeader ? "Orang tua" : undefined);
  const infoStrip = pageHeader?.infoStrip ?? pageHeader?.description;

  return (
    <header className="shrink-0 bg-[#323330] px-4 pb-[14px] pt-[max(16px,env(safe-area-inset-top))] text-[#F1EDE4]">
      <div className="flex items-start justify-between gap-3">
        {pageHeader ? (
          <div className="flex min-w-0 flex-1 items-start gap-2">
            {pageHeader.backHref ? (
              <Link
                href={pageHeader.backHref}
                aria-label={pageHeader.backLabel ?? "Kembali"}
                className="mt-0.5 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-[#F1EDE4] hover:bg-[rgba(241,237,228,0.08)]"
              >
                <ArrowLeft className="size-5" aria-hidden />
              </Link>
            ) : null}
            <div className="min-w-0 flex-1">
              {eyebrow ? (
                <p
                  className="text-[11px] font-semibold uppercase tracking-[1.4px] text-[#C6B29A]"
                  suppressHydrationWarning
                >
                  {eyebrow}
                </p>
              ) : null}
              <h1 className="truncate text-[20px] font-bold leading-tight text-[#F1EDE4]">
                {pageHeader.title}
              </h1>
            </div>
          </div>
        ) : (
          <div className="min-w-0 flex-1" aria-hidden />
        )}

        <ParentProfileMenu />
      </div>

      {infoStrip ? (
        <p className="mt-2.5 rounded-lg bg-[rgba(241,237,228,0.08)] px-[9px] py-1.5 text-[11.5px] leading-snug text-[#F1EDE4]">
          {infoStrip}
        </p>
      ) : null}
    </header>
  );
}
