import type { ChildEnergyBreakdown } from "@/lib/parent/parent-home-data";
import { formatEnergy } from "@/lib/energy/format-energy";
import { cn } from "@/lib/utils";

const PARTS: { key: keyof ChildEnergyBreakdown; label: string; dot: string }[] = [
  { key: "wallet", label: "Dompet", dot: "bg-[#AB8B65]" },
  { key: "goals", label: "Target", dot: "bg-[#637B54]" },
  { key: "savings", label: "Tabungan", dot: "bg-[#C6B29A]" },
  { key: "gold", label: "Emas", dot: "bg-[#8E4B3A]" },
];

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
        <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-[#E7E0D2]" aria-hidden>
          {PARTS.filter((p) => breakdown[p.key] > 0).map((p) => (
            <span key={p.key} className={p.dot} style={{ flexGrow: breakdown[p.key], flexBasis: 0 }} />
          ))}
        </div>
      ) : null}
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[12.5px]">
        {visible.map((p) => (
          <div key={p.key} className="flex items-center justify-between gap-2">
            <dt className="flex items-center gap-1.5 text-[#6E6A60]">
              <span className={cn("size-1.5 rounded-full", p.dot)} aria-hidden />
              {p.label}
            </dt>
            <dd className="tabular-nums text-[#323330]">
              {p.key === "gold" && breakdown.gold > 0 ? "≈" : ""}
              {formatEnergy(breakdown[p.key])}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
