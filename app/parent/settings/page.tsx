import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/get-session-context";
import { ParentPageHeaderSync } from "@/components/layout/parent-page-header-context";
import { InviteCreator } from "@/components/parent/invite-creator";
import { PaList, PaSection } from "@/components/parent/ui/pa-ui";
import {
  User,
  Users,
  Compass,
  ChevronRight,
  Shield,
  LogOut,
  PiggyBank,
  BookOpen,
  Gift,
  type LucideIcon,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Pengaturan Orang Tua — Habiku",
  robots: { index: false },
};

export default async function ParentSettingsPage() {
  const context = await getSessionContext();

  if (!context) {
    redirect("/login");
  }

  const { account, family } = context;
  const isPrimary = account.role === "primary_parent";

  return (
    <div className="space-y-4">
      <ParentPageHeaderSync
        title="Pengaturan"
        description="Akun, keluarga, dan preferensi aplikasi."
      />

      <PaList>
        <li className="flex items-center gap-3 px-3 py-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <User className="size-5" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {account.display_name || "Orang Tua Habiku"}
            </p>
            <p className="text-xs text-muted-foreground">
              {isPrimary ? "Orang tua utama" : "Orang tua kedua"}
            </p>
          </div>
        </li>
        <li className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm">
          <span className="flex items-center gap-2 text-muted-foreground">
            <Users className="size-4" aria-hidden />
            Keluarga
          </span>
          <span className="truncate font-medium text-foreground">{family.name}</span>
        </li>
      </PaList>

      <InviteCreator isPrimary={isPrimary} />

      <PaSection title="Dompet & energi">
        <PaList>
          <SettingsRow href="/parent/savings" icon={PiggyBank} title="Tabungan digital" desc="Kantong per anak dan persetujuan penarikan" />
          <SettingsRow href="/parent/incidental" icon={Gift} title="Reward insidental" desc="Energi di luar misi rutin" />
          <SettingsRow href="/parent/ledger" icon={BookOpen} title="Buku besar energi" desc="Semua transaksi energi keluarga" />
        </PaList>
      </PaSection>

      <PaSection title="Keamanan">
        <PaList>
          <SettingsRow href="/parent/settings/child-pin" icon={Shield} title="PIN child-lock" desc="PIN per anak untuk Mode Anak" />
        </PaList>
      </PaSection>

      <PaSection title="Aplikasi">
        <PaList>
          <SettingsRow href="/parent/settings/engagement" icon={Compass} title="Fitur keluarga" desc="Tabungan, emas, bunga, pengingat, dan tip" />
        </PaList>
      </PaSection>

      <form action="/auth/sign-out" method="POST">
        <button
          type="submit"
          className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-border bg-card text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
        >
          <LogOut className="size-4" aria-hidden />
          Keluar dari akun
        </button>
      </form>
    </div>
  );
}

function SettingsRow({
  href,
  icon: Icon,
  title,
  desc,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  desc: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex min-h-14 items-center gap-3 px-3 py-2.5 transition-colors hover:bg-muted/50"
      >
        <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-foreground">{title}</span>
          <span className="block truncate text-xs text-muted-foreground">{desc}</span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </li>
  );
}
