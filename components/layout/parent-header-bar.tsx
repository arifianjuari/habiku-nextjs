"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ParentProfileMenu } from "@/components/layout/parent-profile-menu";
import { useParentPageHeader } from "@/components/layout/parent-page-header-context";

export function ParentHeaderBar() {
  const { pageHeader } = useParentPageHeader();

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border bg-white px-3 py-1.5">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          {pageHeader?.timeGreeting ? (
            <div className="min-w-0 flex-1 pr-2">
              <p className="text-[11px] font-medium text-muted-foreground">
                {pageHeader.timeGreeting}
              </p>
              <h1 className="truncate text-base font-semibold leading-tight text-foreground">
                {pageHeader.title}
              </h1>
            </div>
          ) : pageHeader ? (
            <div className="flex min-w-0 flex-1 items-center gap-2 pr-2">
              {pageHeader.backHref ? (
                <Link
                  href={pageHeader.backHref}
                  aria-label={pageHeader.backLabel ?? "Kembali"}
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "icon" }),
                    "-ml-2 size-11 shrink-0"
                  )}
                >
                  <ArrowLeft className="size-5" />
                </Link>
              ) : null}
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-base font-semibold leading-tight text-foreground">
                  {pageHeader.title}
                </h1>
              </div>
            </div>
          ) : (
            <div className="min-w-0 flex-1" aria-hidden />
          )}

          <ParentProfileMenu />
        </div>
      </header>

      {pageHeader?.description ? (
        <div className="border-b border-border bg-white px-3 pb-2 pt-0">
          <div className="mx-auto flex max-w-lg items-start gap-2">
            {pageHeader.backHref ? (
              <div
                className="invisible -ml-2 w-9 shrink-0"
                aria-hidden
              />
            ) : null}
            <p className="min-w-0 flex-1 line-clamp-2 text-xs leading-snug text-muted-foreground">
              {pageHeader.description}
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
