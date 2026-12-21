"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Play, Lock } from "lucide-react";
import { toast } from "sonner";
import { useChildModeStore } from "@/lib/stores/child-mode-store";
import { navigateToChildHomeAfterEnter } from "@/lib/child/enter-child-mode-navigation";
import { createClient } from "@/lib/supabase/client";
import { verifyChildProfilePin } from "@/lib/supabase/rpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type ChildModeEnterDialogProps = {
  profileId: string;
  childName: string;
  className?: string;
};

export function ChildModeEnterDialog({
  profileId,
  childName,
  className,
}: ChildModeEnterDialogProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const enter = useChildModeStore((s) => s.enter);
  const [isOpen, setIsOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const reset = () => {
    setPin("");
    setError(null);
  };

  const handleEnter = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length < 4) {
      setError("PIN harus 4 digit angka.");
      return;
    }

    setError(null);
    const supabase = createClient();

    startTransition(async () => {
      try {
        const { data: isValid, error: rpcError } = await verifyChildProfilePin(
          supabase,
          { p_profile_id: profileId, p_pin: pin },
        );

        if (rpcError) {
          setError(rpcError.message || "Gagal memverifikasi PIN.");
          return;
        }

        if (!isValid) {
          setError("PIN salah. Coba lagi atau ubah PIN di pengaturan profil anak.");
          return;
        }

        enter(profileId, childName);
        setIsOpen(false);
        reset();
        toast.success(`Mode Anak aktif untuk ${childName}`);
        navigateToChildHomeAfterEnter(queryClient, profileId, router);
      } catch {
        setError("Terjadi kesalahan sistem.");
      }
    });
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (!open) reset();
      }}
    >
      <DialogTrigger
        className={cn(
          "inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-card text-[13px] font-medium text-foreground transition-colors hover:bg-muted select-none outline-none focus-visible:ring-2 focus-visible:ring-ring",
          className,
        )}
      >
        <Play className="size-3.5 fill-current" aria-hidden />
        Mode Anak
      </DialogTrigger>
      <DialogContent className="max-w-xs rounded-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-2 text-center text-base font-semibold text-foreground">
            <Lock className="size-4 text-muted-foreground" aria-hidden />
            Buka Mode Anak
          </DialogTitle>
          <DialogDescription className="text-center text-xs text-muted-foreground">
            Masukkan PIN child-lock milik <strong>{childName}</strong> untuk membuka sesi anak di
            perangkat ini.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleEnter} className="space-y-3 pt-1">
          <div className="space-y-1.5">
            <Label htmlFor={`enter-pin-${profileId}`} className="block text-center text-xs font-semibold text-foreground">
              PIN child-lock
            </Label>
            <Input
              id={`enter-pin-${profileId}`}
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              placeholder="••••"
              className="h-11 rounded-lg bg-white text-center text-xl font-semibold tracking-widest"
              autoFocus
            />
          </div>

          {error ? (
            <p className="rounded-lg border border-red-100 bg-red-50 p-2 text-center text-xs font-semibold text-red-600" role="alert">
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            disabled={isPending}
            className="h-11 w-full cursor-pointer rounded-lg font-semibold"
          >
            {isPending ? "Memverifikasi…" : "Masuk Mode Anak"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
