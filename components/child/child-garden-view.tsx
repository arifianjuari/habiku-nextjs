"use client";

import { useChildModeStore } from "@/lib/stores/child-mode-store";
import { useChildGardenData } from "@/lib/hooks/use-child-garden-data";
import { PageLoadingSkeleton } from "@/components/shared/page-loading-skeleton";
import { ChildFetchingIndicator } from "@/components/shared/child-fetching-indicator";
import { SupabaseImage } from "@/components/shared/supabase-image";
import { KidEmptyState, KidLinkButton, KidPageHeader } from "@/components/child/ui/kid-ui";
import { formatEnergy } from "@/lib/energy/format-energy";

/** Tanaman tumbuh makin besar seiring jumlah hadiah, tanpa batas atau hukuman. */
function gardenStage(count: number): { emoji: string; label: string } {
  if (count >= 10) return { emoji: "🌳", label: "Kebunmu sudah jadi hutan kecil!" };
  if (count >= 5) return { emoji: "🌻", label: "Kebunmu sedang berbunga!" };
  if (count >= 2) return { emoji: "🌿", label: "Kebunmu mulai rimbun!" };
  if (count >= 1) return { emoji: "🌱", label: "Tunas pertamamu sudah tumbuh!" };
  return { emoji: "🪴", label: "Pot ini menunggu hadiah pertamamu." };
}

function formatMonth(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", { month: "short", year: "numeric" }).format(new Date(iso));
}

export function ChildGardenView() {
  const { profileId } = useChildModeStore();
  const { data: goals = [], isLoading, isFetching } = useChildGardenData(profileId);

  if (!profileId || (isLoading && goals.length === 0)) {
    return <PageLoadingSkeleton variant="child" className="min-h-[50vh]" />;
  }

  const stage = gardenStage(goals.length);
  const totalEnergy = goals.reduce((sum, goal) => sum + goal.target_hp, 0);

  return (
    <div className="relative space-y-5" data-fetching={isFetching ? "" : undefined}>
      <ChildFetchingIndicator isFetching={isFetching && goals.length > 0} />

      <KidPageHeader emoji="🏆" tone="lime" title="Kebun" subtitle="Semua hadiah yang sudah kamu raih." />

      <section
        className="relative overflow-hidden rounded-[2rem] border-2 border-lime-200 bg-gradient-to-b from-sky-100 via-lime-50 to-lime-200 p-5 text-center shadow-[0_4px_0_#bef264]"
        aria-labelledby="garden-summary"
      >
        <span aria-hidden className="block text-7xl leading-none">
          {stage.emoji}
        </span>
        <p id="garden-summary" className="mt-3 font-kid text-4xl font-bold tabular-nums text-stone-900">
          {goals.length}
          <span className="ml-1.5 text-xl font-semibold text-stone-700">hadiah</span>
        </p>
        <p className="mt-1 text-base font-medium text-lime-900">{stage.label}</p>
        {totalEnergy > 0 ? (
          <p className="mt-2 inline-flex rounded-full bg-white/80 px-3 py-1 text-sm font-semibold text-stone-700">
            ⚡ {formatEnergy(totalEnergy)} energi sudah jadi hadiah
          </p>
        ) : null}
      </section>

      {goals.length === 0 ? (
        <KidEmptyState
          emoji="🎁"
          title="Kebun masih kosong"
          action={
            <KidLinkButton href="/child/targets" tone="rose">
              Lihat targetku
            </KidLinkButton>
          }
        >
          Penuhi satu target hadiah, nanti hadiahnya tumbuh di sini.
        </KidEmptyState>
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {goals.map((goal) => (
            <li
              key={goal.id}
              className="overflow-hidden rounded-[1.5rem] border-2 border-[#F0E4D3] bg-white shadow-[0_4px_0_#F0E4D3]"
            >
              {goal.image_url ? (
                <div className="relative h-28 w-full">
                  <SupabaseImage
                    src={goal.image_url}
                    alt={goal.title}
                    fill
                    className="object-cover"
                    sizes="(max-width: 512px) 50vw, 240px"
                  />
                </div>
              ) : (
                <div aria-hidden className="flex h-28 w-full items-center justify-center bg-gradient-to-br from-amber-100 to-lime-100 text-5xl">
                  🏆
                </div>
              )}
              <div className="p-3">
                <h2 className="line-clamp-2 font-kid text-base font-semibold leading-snug text-stone-900">
                  {goal.title}
                </h2>
                <p className="mt-1 text-sm text-stone-600">
                  ⚡ {formatEnergy(goal.target_hp)}
                  {goal.updated_at ? ` · ${formatMonth(goal.updated_at)}` : ""}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
