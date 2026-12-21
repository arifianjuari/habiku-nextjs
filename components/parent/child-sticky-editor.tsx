"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ChevronDown, StickyNote } from "lucide-react";
import { setChildStickyMessageAction } from "@/app/parent/engagement/actions";
import { cn } from "@/lib/utils";

type ChildStickyEditorProps = {
  profileId: string;
  childName: string;
  initialMessage: string | null;
};

/** Pesan sticky khusus anak; tertutup secara default agar kartu profil tetap ringkas. */
export function ChildStickyEditor({
  profileId,
  childName,
  initialMessage,
}: ChildStickyEditorProps) {
  const [message, setMessage] = useState(initialMessage ?? "");
  const [savedMessage, setSavedMessage] = useState(initialMessage ?? "");
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const panelId = `sticky-${profileId}`;

  const handleSave = () => {
    startTransition(async () => {
      const res = await setChildStickyMessageAction(profileId, message);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      setSavedMessage(message);
      setOpen(false);
      toast.success(`Pesan untuk ${childName} tersimpan.`);
    });
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex min-h-11 w-full items-center gap-2 px-3 text-left text-[13px] transition-colors hover:bg-muted/50"
      >
        <StickyNote className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="shrink-0 font-medium text-foreground">Pesan khusus</span>
        <span className="min-w-0 flex-1 truncate text-muted-foreground">
          {savedMessage.trim() ? savedMessage : "Belum ada"}
        </span>
        <ChevronDown
          className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open ? (
        <div id={panelId} className="space-y-2 px-3 pb-3">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={200}
            rows={3}
            placeholder="Pesan pribadi (menggantikan pesan keluarga jika diisi)"
            className="w-full resize-none rounded-lg border border-border bg-white px-2.5 py-2 text-sm leading-snug focus:outline-none focus:ring-2 focus:ring-ring"
            aria-label={`Pesan khusus untuk ${childName}`}
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs tabular-nums text-muted-foreground">{message.length}/200</span>
            <button
              type="button"
              disabled={isPending}
              onClick={handleSave}
              className="inline-flex min-h-10 items-center rounded-lg bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {isPending ? "Menyimpan…" : "Simpan"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
