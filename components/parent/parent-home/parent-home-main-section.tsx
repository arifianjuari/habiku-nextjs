import Link from "next/link";
import { UserPlus } from "lucide-react";
import { getFamilyAggregates } from "@/lib/parent/parent-home-data";
import { ParentHomeHero } from "@/components/parent/parent-home-hero";
import { ParentQuickActions } from "@/components/parent/parent-quick-actions";
import { ChildrenCarousel } from "@/components/parent/children-carousel";
import { PaEmpty, PaSection, PaSectionLink } from "@/components/parent/ui/pa-ui";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
    childrenWithData,
  } = await getFamilyAggregates(familyId);

  return (
    <>
      <ParentHomeHero
        pendingCount={pendingCount}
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
              <Link href="/parent/profil-anak" className={cn(buttonVariants(), "min-h-11 px-4")}>
                Buat profil anak
              </Link>
            }
          >
            Tambahkan profil pertama supaya bisa membuat misi harian dan target hadiah.
          </PaEmpty>
        )}
      </PaSection>
    </>
  );
}
