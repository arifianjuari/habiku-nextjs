import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ChildModeGuard } from "@/components/child/child-mode-guard";
import { ChildTabPrefetch } from "@/components/child/child-tab-prefetch";
import { ChildBottomNav } from "@/components/layout/child-bottom-nav";
import { ChildHeader } from "@/components/layout/child-header";
import {
  CHILD_MODE_COOKIE,
  isChildModeCookieValue,
} from "@/lib/child/child-mode-session";
import { getServerChildProfileId } from "@/lib/child/get-server-child-profile-id";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function ChildLayout({ children }: { children: React.ReactNode }) {
  const [profileId, cookieStore] = await Promise.all([getServerChildProfileId(), cookies()]);
  const childModeActive = isChildModeCookieValue(cookieStore.get(CHILD_MODE_COOKIE)?.value);
  const serverSessionReady = childModeActive && profileId !== null;

  return (
    <ChildModeGuard serverSessionReady={serverSessionReady} serverProfileId={profileId}>
      <ChildTabPrefetch />
      {/* Kanvas putih bersih seperti beranda orang tua; warna anak tetap di kartu dan aksen. */}
      <div className="flex h-dvh max-h-dvh flex-col overflow-hidden bg-white">
        <ChildHeader />
        <main className="mx-auto min-h-0 w-full max-w-lg flex-1 overflow-y-auto px-4 py-4">
          {children}
        </main>
        <ChildBottomNav />
      </div>
    </ChildModeGuard>
  );
}
