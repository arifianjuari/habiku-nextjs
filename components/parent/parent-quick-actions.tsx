import Link from "next/link";
import { ClipboardCheck, Gift, ReceiptText, ShoppingBag, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type QuickAction = {
  href: string;
  label: string;
  icon: LucideIcon;
  iconClass: string;
  wellClass: string;
  badge?: number;
  ariaLabel?: string;
};

type ParentQuickActionsProps = {
  pendingCount: number;
};

export function ParentQuickActions({ pendingCount }: ParentQuickActionsProps) {
  const hasPending = pendingCount > 0;
  const actions: QuickAction[] = [
    {
      href: "/parent/queue",
      label: "Tinjau misi",
      icon: ClipboardCheck,
      iconClass: hasPending ? "text-amber-800" : "text-primary",
      wellClass: hasPending ? "bg-amber-100" : "bg-primary/10",
      badge: pendingCount,
      ariaLabel: hasPending ? `Tinjau misi, ${pendingCount} menunggu` : "Tinjau misi",
    },
    {
      href: "/parent/incidental",
      label: "Beri bonus",
      icon: Gift,
      iconClass: "text-amber-800",
      wellClass: "bg-amber-100",
    },
    {
      href: "/parent/savings?belanja=1",
      label: "Dibelikan",
      icon: ShoppingBag,
      iconClass: "text-emerald-800",
      wellClass: "bg-emerald-100",
    },
    {
      href: "/parent/ledger",
      label: "Riwayat",
      icon: ReceiptText,
      iconClass: "text-primary",
      wellClass: "bg-primary/10",
    },
  ];

  return (
    <nav
      aria-label="Aksi cepat"
      className="grid grid-cols-4 overflow-hidden rounded-2xl border border-border bg-card shadow-[0_8px_18px_-6px_rgba(15,23,20,0.14)]"
    >
      {actions.map(({ href, label, icon: Icon, iconClass, wellClass, badge, ariaLabel }) => (
        <Link
          key={href}
          href={href}
          aria-label={ariaLabel}
          className="flex min-h-[5.5rem] cursor-pointer flex-col items-center justify-center gap-1.5 px-1 py-3 text-center text-foreground transition-colors hover:bg-muted/50 active:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <span className={cn("relative flex size-11 items-center justify-center rounded-2xl", wellClass)}>
            <Icon className={cn("size-6", iconClass)} aria-hidden />
            {badge && badge > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-800 px-1 text-[10px] font-bold text-white">
                {badge > 99 ? "99+" : badge}
              </span>
            ) : null}
          </span>
          <span className="text-[11px] font-semibold leading-tight">{label}</span>
        </Link>
      ))}
    </nav>
  );
}
