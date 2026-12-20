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
      className="relative z-40 shrink-0 px-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-1.5"
      aria-label="Navigasi orang tua"
    >
      {/* Kapsul mengambang: memisahkan navigasi dari konten tanpa bar penuh selebar layar. */}
      <ul className="mx-auto flex max-w-lg items-stretch justify-around rounded-full border border-border bg-card px-1.5 py-1.5 shadow-[0_4px_16px_rgba(15,23,20,0.06)]">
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
                  "flex min-h-12 flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-[11px] leading-none transition-colors",
                  active
                    ? "font-medium text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex size-9 items-center justify-center rounded-full",
                    active ? "bg-foreground/10 text-foreground" : "text-muted-foreground",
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
