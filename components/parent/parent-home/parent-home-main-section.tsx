import Link from "next/link";
import { UserPlus } from "lucide-react";
import { getFamilyAggregates } from "@/lib/parent/parent-home-data";
import { ParentHomeHero } from "@/components/parent/parent-home-hero";
import { ParentQuickActions } from "@/components/parent/parent-quick-actions";
import { ChildrenCarousel } from "@/components/parent/children-carousel";
import { PaEmpty, PaSection, PaSectionLink } from "@/components/parent/ui/pa-ui";

type ParentHomeMainSectionProps = {
  familyId: string;
};

export async function ParentHomeMainSection({
  familyId,
}: ParentHomeMainSectionProps) {
  const {
    activeGoalsCount,
    pendingCount,
    totalTasksCount,
    familyEnergy,
    childrenWithData,
  } = await getFamilyAggregates(familyId);

  return (
    <div className="space-y-4">
      {pendingCount > 0 ? (
        <Link
          href="/parent/queue"
          className="block rounded-xl border-[1.5px] border-[#AB8B65] bg-[#F1EDE4] px-3 py-2.5 text-[13.5px] font-semibold text-[#323330]"
        >
          {pendingCount} misi menunggu tinjauan. Buka antrean untuk menyetujui bukti.
        </Link>
      ) : null}

      <ParentHomeHero
        pendingCount={pendingCount}
        familyEnergy={familyEnergy}
        childrenCount={childrenWithData.length}
        activeGoalsCount={activeGoalsCount}
        totalTasksCount={totalTasksCount}
      />
      <ParentQuickActions pendingCount={pendingCount} />

      <PaSection
        id="parent-children-heading"
        title="Anak"
        count={childrenWithData.length || undefined}
        action={
          <PaSectionLink href="/parent/profil-anak">
            {childrenWithData.length > 1 ? "Atur urutan" : "Tambah profil"}
          </PaSectionLink>
        }
      >
        {childrenWithData.length > 0 ? (
          <ChildrenCarousel items={childrenWithData} />
        ) : (
          <PaEmpty
            icon={<UserPlus className="size-6" aria-hidden />}
            title="Belum ada profil anak"
            action={
              <Link
                href="/parent/profil-anak"
                className="inline-flex min-h-11 items-center rounded-xl bg-[#323330] px-4 text-[14px] font-semibold text-[#F1EDE4]"
              >
                Buat profil anak
              </Link>
            }
          >
            Tambahkan profil pertama supaya bisa membuat misi harian dan target hadiah.
          </PaEmpty>
        )}
      </PaSection>
    </div>
  );
}
