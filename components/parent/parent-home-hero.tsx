import { PaStatGrid } from "@/components/parent/ui/pa-ui";

type ParentHomeHeroProps = {
  pendingCount: number;
  childrenCount: number;
  activeGoalsCount: number;
  totalTasksCount: number;
};

/** Ringkasan keluarga dalam satu baris angka. "Menunggu" disorot bila ada. */
export function ParentHomeHero({
  pendingCount,
  childrenCount,
  activeGoalsCount,
  totalTasksCount,
}: ParentHomeHeroProps) {
  return (
    <PaStatGrid
      items={[
        {
          label: "Menunggu",
          value: pendingCount,
          href: "/parent/queue",
          tone: pendingCount > 0 ? "attention" : "default",
        },
        { label: "Anak", value: childrenCount, href: "/parent/profil-anak" },
        { label: "Target aktif", value: activeGoalsCount, href: "/parent/targets" },
        { label: "Misi", value: totalTasksCount, href: "/parent/tasks" },
      ]}
    />
  );
}
