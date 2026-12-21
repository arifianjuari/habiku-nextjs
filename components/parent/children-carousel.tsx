"use client";

import { ChildCard } from "@/components/parent/child-card";
import type { ParentDashboardChild } from "@/lib/parent/parent-home-data";

type ChildrenCarouselProps = {
  items: ParentDashboardChild[];
};

/** Daftar anak bertumpuk (bukan geser): semua anak terlihat tanpa menggeser layar. */
export function ChildrenCarousel({ items }: ChildrenCarouselProps) {
  return (
    <ul className="space-y-2" aria-label="Daftar profil anak">
      {items.map((item) => (
        <li key={item.child.id}>
          <ChildCard
            child={item.child}
            activeGoal={item.activeGoal}
            points={item.points}
            breakdown={item.breakdown}
          />
        </li>
      ))}
    </ul>
  );
}
