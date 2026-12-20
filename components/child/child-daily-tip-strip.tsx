import type { DailyTip } from "@/lib/child/engagement-types";

type ChildDailyTipStripProps = {
  tip: DailyTip;
  microAnimEnabled: boolean;
};

export function ChildDailyTipStrip({ tip }: ChildDailyTipStripProps) {
  return (
    <section
      className="rounded-[1.75rem] border-2 border-amber-200 bg-amber-50 p-4 shadow-[0_4px_0_#fde68a]"
      aria-labelledby="child-home-tip"
    >
      <p id="child-home-tip" className="font-kid text-sm font-semibold text-amber-900">
        <span aria-hidden>{tip.emoji || "💡"}</span> Tahukah kamu?
      </p>
      <h2 className="mt-1 font-kid text-lg font-semibold text-stone-900">{tip.title}</h2>
      <p className="mt-1 text-base leading-relaxed text-stone-700 text-pretty">{tip.body}</p>
    </section>
  );
}
