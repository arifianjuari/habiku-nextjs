"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Home, ListTodo, Target, Users, PiggyBank } from "lucide-react";
import { prefetchParentTabData } from "@/lib/parent/prefetch-parent-queries";
import { cn } from "@/lib/utils";

const items = [
  { href: "/parent", label: "Beranda", icon: Home, exact: true },
  { href: "/parent/tasks", label: "Misi", icon: ListTodo },
  { href: "/parent/savings", label: "Tabungan", icon: PiggyBank },
  { href: "/parent/targets", label: "Target", icon: Target },
  { href: "/parent/profil-anak", label: "Anak", icon: Users },
] as const;

type ParentBottomNavProps = {
  familyId: string | null;
};

export function ParentBottomNav({ familyId }: ParentBottomNavProps) {
  const pathname = usePathname();
  const queryClient = useQueryClient();

  const warmTab = (href: string) => {
    if (!familyId) return;
    void prefetchParentTabData(queryClient, familyId, href);
  };

  return (
    <nav
      className="relative z-40 shrink-0 border-t border-border bg-white pb-[env(safe-area-inset-bottom)]"
      aria-label="Navigasi orang tua"
    >
      {/* Bar penuh rata: navigasi formal, tidak mengambang di atas konten. */}
      <ul className="mx-auto flex max-w-lg items-stretch justify-around px-1">
        {items.map(({ href, label, icon: Icon, ...rest }) => {
          const exact = "exact" in rest && rest.exact;
          const active = exact ? pathname === href : pathname.startsWith(href);

          return (
            <li key={href} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                onPointerEnter={() => warmTab(href)}
                onFocus={() => warmTab(href)}
                onTouchStart={() => warmTab(href)}
                className={cn(
                  "relative flex min-h-14 flex-col items-center justify-center gap-1 px-0.5 text-[11px] leading-none transition-colors",
                  active
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active ? (
                  <span className="absolute inset-x-4 top-0 h-0.5 rounded-b bg-foreground" aria-hidden />
                ) : null}
                <Icon className="size-5" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                <span className="max-w-full truncate">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
