"use client";

import { useTransition } from "react";
import { MessageCircleHeart } from "lucide-react";
import { toast } from "sonner";
import { thankBroadcastAction } from "@/app/child/actions";
import { Button } from "@/components/ui/button";

type ChildBroadcastStickyProps = {
  profileId: string;
  message: string;
  microAnimEnabled: boolean;
};

export function ChildBroadcastSticky({
  profileId,
  message,
}: ChildBroadcastStickyProps) {
  const [isPending, startTransition] = useTransition();

  const handleThanks = () => {
    startTransition(async () => {
      const res = await thankBroadcastAction(profileId);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Terima kasih sudah dikirim ke Papa atau Mama.");
    });
  };

  return (
    <section
      className="rounded-3xl border border-primary/15 bg-[color-mix(in_srgb,var(--primary)_10%,white)] p-4"
      aria-labelledby="child-home-sticky"
    >
      <div className="flex items-start gap-2.5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <MessageCircleHeart className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 space-y-1">
          <h2 id="child-home-sticky" className="text-sm font-semibold text-foreground">
            Pesan dari Papa/Mama
          </h2>
          <p className="text-sm leading-relaxed text-foreground text-pretty">{message}</p>
        </div>
      </div>
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        onClick={handleThanks}
        className="mt-3 h-11 w-full cursor-pointer rounded-2xl border-primary/20 bg-white font-semibold"
      >
        {isPending ? "Mengirim..." : "Kirim terima kasih"}
      </Button>
    </section>
  );
}
