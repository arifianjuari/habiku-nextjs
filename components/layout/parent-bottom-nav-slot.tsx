import { Suspense } from "react";
import { getSessionContext } from "@/lib/auth/get-session-context";
import { ParentBottomNav } from "@/components/layout/parent-bottom-nav";
import { ParentTabPrefetch } from "@/components/parent/parent-tab-prefetch";

async function ParentBottomNavWithFamily() {
  const context = await getSessionContext();
  const familyId = context?.family.id ?? null;

  return (
    <>
      <ParentTabPrefetch familyId={familyId} />
      <ParentBottomNav familyId={familyId} />
    </>
  );
}

function ParentBottomNavFallback() {
  return (
    <nav
      className="relative z-40 shrink-0 px-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-1.5"
      aria-hidden
    >
      <div className="mx-auto flex h-[4.25rem] max-w-lg animate-pulse items-center justify-around rounded-full border border-border/70 bg-card px-3 shadow-[0_10px_28px_rgba(15,40,30,0.10)]">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="size-8 rounded-full bg-muted/80" />
        ))}
      </div>
    </nav>
  );
}

export function ParentBottomNavSlot() {
  return (
    <Suspense fallback={<ParentBottomNavFallback />}>
      <ParentBottomNavWithFamily />
    </Suspense>
  );
}
