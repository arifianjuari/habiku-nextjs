import type { DailyTip } from "@/lib/child/engagement-types";

type ChildDailyTipStripProps = {
  tip: DailyTip;
  microAnimEnabled: boolean;
};

export function ChildDailyTipStrip({ tip }: ChildDailyTipStripProps) {
  return (
    <section
      className="rounded-3xl border border-amber-200/80 bg-[color-mix(in_srgb,#f59e0b_10%,white)] p-4"
      aria-labelledby="child-home-tip"
    >
      <p id="child-home-tip" className="text-xs font-medium text-amber-900">
        Tahukah kamu
      </p>
      <h2 className="mt-1 text-sm font-semibold text-foreground">{tip.title}</h2>
      <p className="mt-1 text-sm leading-relaxed text-foreground/80 text-pretty">{tip.body}</p>
    </section>
  );
}
