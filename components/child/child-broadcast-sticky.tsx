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
      className="relative rounded-[1.75rem] border-2 border-sky-200 bg-sky-50 p-4 shadow-[0_4px_0_#bae6fd]"
      aria-labelledby="child-home-sticky"
    >
      <div className="flex items-start gap-2.5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sky-500 text-white">
          <MessageCircleHeart className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 space-y-1">
          <h2 id="child-home-sticky" className="font-kid text-base font-semibold text-sky-900">
            Pesan dari Papa/Mama
          </h2>
          <p className="text-base leading-relaxed text-stone-800 text-pretty">{message}</p>
        </div>
      </div>
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        onClick={handleThanks}
        className="mt-3 h-12 w-full cursor-pointer rounded-2xl border-2 border-sky-200 bg-white font-kid text-base font-semibold text-sky-900 hover:bg-sky-100"
      >
        {isPending ? "Mengirim..." : "Kirim terima kasih 💌"}
      </Button>
    </section>
  );
}
