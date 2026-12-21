import Link from "next/link";

type ParentHomeHeroProps = {
  childrenCount: number;
  activeGoalsCount: number;
  totalTasksCount: number;
};

export function ParentHomeHero({
  childrenCount,
  activeGoalsCount,
  totalTasksCount,
}: ParentHomeHeroProps) {
  return (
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
  );
}
