"use client";

import { useState, useTransition } from "react";
import { PaCard } from "@/components/parent/ui/pa-ui";
import { toast } from "sonner";
import { Radio } from "lucide-react";
import { setFamilyBroadcastMessageAction } from "@/app/parent/engagement/actions";
import { CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type FamilyBroadcastEditorProps = {
  initialMessage: string | null;
};

export function FamilyBroadcastEditor({ initialMessage }: FamilyBroadcastEditorProps) {
  const [message, setMessage] = useState(initialMessage ?? "");
  const [isPending, startTransition] = useTransition();

  const handleSave = () => {
    startTransition(async () => {
      const res = await setFamilyBroadcastMessageAction(message);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Pesan untuk semua anak tersimpan!");
    });
  };

  return (
    <PaCard className="space-y-2 p-3">
      <Label
        htmlFor="family-broadcast"
        className="flex items-center gap-1.5 text-[13px] font-medium text-foreground"
      >
        <Radio className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        Pesan untuk semua anak
      </Label>
      <textarea
        id="family-broadcast"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        maxLength={280}
        rows={2}
        placeholder="Contoh: Semangat misi hari ini, kita bangga padamu!"
        className="w-full resize-none rounded-lg border border-border bg-white px-2.5 py-2 text-sm leading-snug focus:outline-none focus:ring-2 focus:ring-ring"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs tabular-nums text-muted-foreground">{message.length}/280</span>
        <button
          type="button"
          disabled={isPending}
          onClick={handleSave}
          className="inline-flex min-h-10 cursor-pointer items-center rounded-lg bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          {isPending ? "Menyimpan…" : "Simpan"}
        </button>
      </div>
    </PaCard>
  );
}
