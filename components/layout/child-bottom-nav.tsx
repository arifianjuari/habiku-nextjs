"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Home, ListTodo, Target, Sprout, PiggyBank } from "lucide-react";
import { useChildModeStore } from "@/lib/stores/child-mode-store";
import { prefetchChildTabData } from "@/lib/child/prefetch-child-queries";
import { isValidChildProfileId } from "@/lib/child/profile-id";
import { cn } from "@/lib/utils";

const items = [
  { href: "/child/home", label: "Beranda", icon: Home },
  { href: "/child/missions", label: "Misi", icon: ListTodo },
  { href: "/child/savings", label: "Tabung", icon: PiggyBank },
  { href: "/child/targets", label: "Target", icon: Target },
  { href: "/child/garden", label: "Kebun", icon: Sprout },
] as const;

export function ChildBottomNav() {
  const pathname = usePathname();
  const profileId = useChildModeStore((s) => s.profileId);
  const queryClient = useQueryClient();

  const warmTab = (href: string) => {
    if (!isValidChildProfileId(profileId)) return;
    void prefetchChildTabData(queryClient, profileId, href);
  };

  return (
    <nav
      className="relative z-40 shrink-0 px-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-1.5"
      aria-label="Navigasi anak"
    >
      {/* Kapsul mengambang yang sama dengan nav orang tua, supaya mode anak tetap satu bahasa visual. */}
      <ul className="mx-auto flex max-w-lg items-stretch justify-around rounded-full border border-primary/15 bg-white px-1.5 py-1.5 shadow-[0_10px_28px_rgba(15,40,30,0.12)]">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <li key={href} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                onPointerEnter={() => warmTab(href)}
                onFocus={() => warmTab(href)}
                onTouchStart={() => warmTab(href)}
                className={cn(
                  "flex min-h-12 flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-[11px] leading-none transition-colors",
                  active
                    ? "font-semibold text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-9 items-center justify-center rounded-full transition-colors",
                    active ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="max-w-full truncate">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
