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
      className="relative z-40 shrink-0 border-t border-[#D9D0BF] bg-[#FBF9F4] px-1 pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5"
      aria-label="Navigasi orang tua"
    >
      <ul className="flex items-stretch justify-around">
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
                  "flex min-h-11 flex-col items-center justify-center gap-1 px-0.5 leading-none",
                  active ? "text-[#4F6844]" : "text-[#6E6A60] hover:text-[#323330]",
                )}
              >
                <span
                  className={cn(
                    "flex h-[26px] w-[34px] items-center justify-center rounded-full",
                    active ? "bg-[#E3E8DC]" : "bg-transparent",
                  )}
                >
                  <Icon className="size-[18px]" strokeWidth={active ? 2.25 : 1.75} aria-hidden />
                </span>
                <span
                  className={cn(
                    "max-w-full truncate text-[11px] whitespace-nowrap",
                    active ? "font-bold" : "font-medium",
                  )}
                >
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
