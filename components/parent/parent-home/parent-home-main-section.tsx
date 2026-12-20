import Link from "next/link";
import { UserPlus } from "lucide-react";
import { getFamilyAggregates } from "@/lib/parent/parent-home-data";
import { ParentHomeHero } from "@/components/parent/parent-home-hero";
import { ParentQuickActions } from "@/components/parent/parent-quick-actions";
import { ChildrenCarousel } from "@/components/parent/children-carousel";
import { Card, CardContent } from "@/components/ui/card";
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
      <div className="space-y-3">
        <ParentHomeHero
          childrenCount={childrenWithData.length}
          activeGoalsCount={activeGoalsCount}
          totalTasksCount={totalTasksCount}
        />
        <ParentQuickActions pendingCount={pendingCount} />
      </div>

      <section aria-labelledby="parent-children-heading" className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="parent-children-heading"
            className="font-heading text-lg font-bold text-foreground"
          >
            Anak
            {childrenWithData.length > 0 ? (
              <span className="ml-1.5 text-sm font-semibold text-primary">
                {childrenWithData.length}
              </span>
            ) : null}
          </h2>
          <Link
            href="/parent/profil-anak"
            className="inline-flex min-h-11 items-center rounded-lg text-sm font-semibold text-primary hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {childrenWithData.length > 1 ? "Atur urutan" : "Tambah profil"}
          </Link>
        </div>

        {childrenWithData.length > 0 ? (
          <ChildrenCarousel items={childrenWithData} />
        ) : (
          <Card className="rounded-3xl border border-dashed border-border bg-muted/30 shadow-[0_8px_18px_-6px_rgba(15,23,20,0.14)]">
            <CardContent className="flex flex-col items-center justify-center p-8 text-center space-y-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <UserPlus className="h-7 w-7" aria-hidden />
              </div>
              <div className="space-y-1 max-w-xs">
                <h3 className="text-sm font-bold text-foreground">Belum ada profil anak</h3>
                <p className="text-xs text-muted-foreground text-pretty">
                  Tambahkan profil pertama supaya bisa membuat misi harian dan target hadiah.
                </p>
              </div>
              <Link
                href="/parent/profil-anak"
                className={cn(buttonVariants({ size: "sm" }), "rounded-xl font-bold")}
              >
                Buat profil anak
              </Link>
            </CardContent>
          </Card>
        )}
      </section>
    </>
  );
}
