"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createFamilyInviteAction } from "@/app/invite/actions";
import { Card, CardContent } from "@/components/ui/card";
import { Share2, Copy, Check, Sparkles, UserPlus } from "lucide-react";

interface InviteCreatorProps {
  isPrimary: boolean;
}

export function InviteCreator({ isPrimary }: InviteCreatorProps) {
  const [token, setToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleCreateInvite = () => {
    if (!isPrimary) {
      toast.error("Hanya Ortu Utama (Primary Parent) yang dapat membuat undangan.");
      return;
    }

    startTransition(async () => {
      const res = await createFamilyInviteAction();
      if (res?.error) {
        toast.error(res.error);
      } else if (res?.success && res.token) {
        setToken(res.token);
        toast.success("Link undangan berhasil dibuat! ✉️");
      }
    });
  };

  const handleCopy = () => {
    if (!token) return;
    const inviteUrl = `${window.location.origin}/invite/${token}`;
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    toast.success("Link undangan berhasil disalin ke papan klip!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card className="ring-0 border border-border rounded-xl overflow-hidden bg-white">
      <CardContent className="p-4 space-y-4">
        <div className="flex gap-3 items-start">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/5 text-primary">
            <UserPlus className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-foreground leading-none">Undang Orang Tua Kedua</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Beri akses kepada pasangan Anda untuk bersama-sama mengelola misi, energi, dan progres target anak.
            </p>
          </div>
        </div>

        {!isPrimary ? (
          <div className="rounded-xl bg-muted/50 border border-border p-3 text-[11px] text-muted-foreground">
            Hanya Ortu Utama (Primary Parent) yang memiliki wewenang untuk membuat link undangan keluarga.
          </div>
        ) : !token ? (
          <Button
            onClick={handleCreateInvite}
            disabled={isPending}
            className="w-full bg-primary hover:bg-primary text-white font-semibold h-10 rounded-xl cursor-pointer flex items-center justify-center gap-2"
          >
            <Share2 className="h-4 w-4" />
            {isPending ? "Membuat Link..." : "Buat Link Undangan"}
          </Button>
        ) : (
          <div className="space-y-3 pt-1">
            <div className="rounded-xl border border-border bg-primary/5 p-3 space-y-2">
              <span className="text-[11px] font-semibold text-primary block leading-none">
                Bagikan link ini kepada pasangan Anda:
              </span>
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  readOnly
                  value={`${window.location.origin}/invite/${token}`}
                  className="flex-1 rounded-lg border border-border bg-white px-2.5 h-8 text-[11px] select-all font-mono text-muted-foreground focus:outline-none"
                />
                <button
                  onClick={handleCopy}
                  className="h-8 w-8 shrink-0 flex items-center justify-center rounded-lg border border-border hover:bg-muted/50 bg-white text-muted-foreground transition-colors cursor-pointer"
                  title="Salin Link"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
              <span className="text-[11px] text-muted-foreground block">
                *Link undangan ini berlaku selama 14 hari dan hanya dapat digunakan sekali.
              </span>
            </div>

            <Button
              variant="outline"
              onClick={() => setToken(null)}
              className="w-full h-8 text-xs font-semibold rounded-lg border-border text-muted-foreground hover:bg-muted/50"
            >
              Reset Undangan
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
