import type { KidTone } from "@/components/child/ui/kid-ui";

/** Satu warna tetap per tempat energi, dipakai di semua halaman anak. */
export const MONEY_KINDS = {
  wallet: { label: "Dompet", emoji: "⚡", tone: "amber", href: "/child/missions" },
  goals: { label: "Target", emoji: "🎯", tone: "rose", href: "/child/targets" },
  savings: { label: "Tabungan", emoji: "🐷", tone: "violet", href: "/child/savings" },
  gold: { label: "Emas", emoji: "🪙", tone: "gold", href: "/child/savings" },
} as const satisfies Record<string, { label: string; emoji: string; tone: KidTone; href: string }>;

export type MoneyKind = keyof typeof MONEY_KINDS;
