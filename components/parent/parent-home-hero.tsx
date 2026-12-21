import Link from "next/link";
import { formatEnergy } from "@/lib/energy/format-energy";

type ParentHomeHeroProps = {
  pendingCount: number;
  familyEnergy: number;
  childrenCount: number;
  activeGoalsCount: number;
  totalTasksCount: number;
};

export function ParentHomeHero({
  pendingCount,
  familyEnergy,
  childrenCount,
  activeGoalsCount,
  totalTasksCount,
}: ParentHomeHeroProps) {
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2.5">
        <Link
          href="/parent/queue"
          className="min-h-[88px] rounded-2xl bg-[#4F6844] px-[14px] py-3 text-[#F1EDE4]"
        >
          <span className="block text-[12px] font-semibold">Menunggu tinjauan</span>
          <span className="mt-1 block text-[30px] font-bold tabular-nums leading-[1.1]">
            {pendingCount}
          </span>
        </Link>
        <Link
          href="/parent/ledger"
          className="min-h-[88px] rounded-2xl bg-[#C6B29A] px-[14px] py-3 text-[#323330]"
        >
          <span className="block text-[12px] font-semibold">Energi keluarga</span>
          <span className="mt-1 block text-[30px] font-bold tabular-nums leading-[1.1]">
            {formatEnergy(familyEnergy)}
          </span>
        </Link>
      </div>
      <p className="px-0.5 text-[12.5px] font-medium text-[#6E6A60]">
        <Link href="/parent/profil-anak" className="font-semibold text-[#323330]">
          {childrenCount} anak
        </Link>
        {" · "}
        <Link href="/parent/targets" className="font-semibold text-[#323330]">
          {activeGoalsCount} target aktif
        </Link>
        {" · "}
        <Link href="/parent/tasks" className="font-semibold text-[#323330]">
          {totalTasksCount} misi
        </Link>
      </p>
    </div>
  );
}
