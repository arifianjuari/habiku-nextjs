import Link from "next/link";
import { ClipboardCheck, Gift, ReceiptText, ShoppingBag, type LucideIcon } from "lucide-react";

type QuickAction = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  ariaLabel?: string;
};

type ParentQuickActionsProps = {
  pendingCount: number;
};

export function ParentQuickActions({ pendingCount }: ParentQuickActionsProps) {
  const actions: QuickAction[] = [
    {
      href: "/parent/queue",
      label: "Tinjau",
      icon: ClipboardCheck,
      badge: pendingCount,
      ariaLabel: pendingCount > 0 ? `Tinjau misi, ${pendingCount} menunggu` : "Tinjau misi",
    },
    { href: "/parent/incidental", label: "Beri bonus", icon: Gift },
    { href: "/parent/savings?belanja=1", label: "Dibelikan", icon: ShoppingBag },
    { href: "/parent/ledger", label: "Riwayat", icon: ReceiptText },
  ];

  return (
    <nav
      aria-label="Aksi cepat"
      className="grid grid-cols-4 overflow-hidden rounded-2xl border border-[#D9D0BF] bg-[#FBF9F4]"
    >
      {actions.map(({ href, label, icon: Icon, badge, ariaLabel }) => (
        <Link
          key={href}
          href={href}
          aria-label={ariaLabel}
          className="flex min-h-16 flex-col items-center justify-center gap-1 border-r border-[#D9D0BF] px-1 py-2 text-center text-[#323330] last:border-r-0 hover:bg-[#E7E0D2]"
        >
          <span className="relative">
            <Icon className="size-5 text-[#4F6844]" strokeWidth={1.75} aria-hidden />
            {badge && badge > 0 ? (
              <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#8E4B3A] px-1 text-[11px] font-semibold leading-none text-[#F1EDE4] tabular-nums">
                {badge > 99 ? "99+" : badge}
              </span>
            ) : null}
          </span>
          <span className="text-[12px] font-semibold leading-tight">{label}</span>
        </Link>
      ))}
    </nav>
  );
}
