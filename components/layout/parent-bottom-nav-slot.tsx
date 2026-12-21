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
      className="relative z-40 shrink-0 border-t border-[#D9D0BF] bg-[#FBF9F4] px-1 pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5"
      aria-hidden
    >
      <div className="flex h-11 animate-pulse items-center justify-around">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-[26px] w-[34px] rounded-full bg-[#E7E0D2]" />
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
