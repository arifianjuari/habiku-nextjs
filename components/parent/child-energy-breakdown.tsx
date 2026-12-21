import type { ChildEnergyBreakdown } from "@/lib/parent/parent-home-data";
import { formatEnergy } from "@/lib/energy/format-energy";
import { cn } from "@/lib/utils";

const PARTS: { key: keyof ChildEnergyBreakdown; label: string; dot: string }[] = [
  { key: "wallet", label: "Dompet", dot: "bg-amber-400" },
  { key: "goals", label: "Target", dot: "bg-rose-400" },
  { key: "savings", label: "Tabungan", dot: "bg-violet-400" },
  { key: "gold", label: "Emas", dot: "bg-yellow-500" },
];

/**
 * Rincian total energi anak per tempat. Dompet selalu tampil; tempat lain hanya
 * bila berisi (atau semua bila showAll). Emas = perkiraan nilai jual (≈).
 */
export function ChildEnergyBreakdownView({
  breakdown,
  showAll = false,
  className,
}: {
  breakdown: ChildEnergyBreakdown;
  showAll?: boolean;
  className?: string;
}) {
  const total = breakdown.wallet + breakdown.goals + breakdown.savings + breakdown.gold;
  const visible = PARTS.filter((p) => showAll || p.key === "wallet" || breakdown[p.key] > 0);

  return (
    <div className={className}>
      {total > 0 ? (
        <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          {PARTS.filter((p) => breakdown[p.key] > 0).map((p) => (
            <span key={p.key} className={p.dot} style={{ flexGrow: breakdown[p.key], flexBasis: 0 }} />
          ))}
        </div>
      ) : null}
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
        {visible.map((p) => (
          <div key={p.key} className="flex items-center justify-between gap-2">
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <span className={cn("size-1.5 rounded-full", p.dot)} aria-hidden />
              {p.label}
            </dt>
            <dd className="tabular-nums text-foreground">
              {p.key === "gold" && breakdown.gold > 0 ? "≈" : ""}
              {formatEnergy(breakdown[p.key])}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
