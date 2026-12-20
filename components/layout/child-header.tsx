"use client";

import { useEffect, useState, useTransition } from "react";
import {
  navigateToParentDashboardAfterChildExit,
  useChildModeStore,
} from "@/lib/stores/child-mode-store";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { verifyChildProfilePin } from "@/lib/supabase/rpc";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock } from "lucide-react";

export function ChildHeader() {
  const profileId = useChildModeStore((s) => s.profileId);
  const profileName = useChildModeStore((s) => s.profileName);
  const exit = useChildModeStore((s) => s.exit);
  const [hasMounted, setHasMounted] = useState(false);

  const [pin, setPin] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const handleExitVerification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileId) {
      toast.error("ID profil anak tidak valid.");
      return;
    }
    if (pin.length < 4) {
      setError("PIN harus berupa 4 digit angka.");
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
          toast.error(rpcError.message || "Gagal memverifikasi PIN.");
        } else if (!isValid) {
          setError("PIN salah. Silakan minta bantuan Papa atau Mama.");
        } else {
          exit();
          toast.success("Berhasil keluar dari Mode Anak.");
          setIsOpen(false);
          navigateToParentDashboardAfterChildExit();
        }
      } catch (err) {
        console.error(err);
        setError("Terjadi kesalahan sistem.");
      }
    });
  };

  const displayName = hasMounted ? (profileName ?? "Anak") : "Anak";
  const initial = displayName.trim().charAt(0).toUpperCase() || "A";

  return (
    <header className="sticky top-0 z-30 bg-[#FFF8EE]/95 px-4 pb-2 pt-3 backdrop-blur">
      <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden
            className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 font-kid text-lg font-bold text-white shadow-[0_3px_0_#0f766e]"
          >
            {initial}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="text-xs font-medium text-stone-500">Mode Anak</p>
            <p className="truncate font-kid text-lg font-semibold text-stone-900">{displayName}</p>
          </div>
        </div>

        <Dialog
          open={isOpen}
          onOpenChange={(open) => {
            setIsOpen(open);
            setError(null);
            setPin("");
          }}
        >
          <DialogTrigger className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-2 border-[#F0E4D3] bg-white px-3 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-50 active:bg-stone-100">
            <Lock className="size-4" aria-hidden />
            Keluar
          </DialogTrigger>
          <DialogContent className="max-w-xs rounded-2xl border border-border bg-card">
            <DialogHeader>
              <DialogTitle className="flex items-center justify-center gap-2 text-center font-heading text-lg font-bold text-foreground">
                <Lock className="h-5 w-5 text-primary" aria-hidden />
                Keluar Mode Anak
              </DialogTitle>
              <DialogDescription className="text-center text-xs text-muted-foreground">
                Masukkan PIN anak milik <strong>{hasMounted ? profileName : "Anak"}</strong> untuk kembali ke dasbor orang tua.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleExitVerification} className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label htmlFor="exit-pin" className="block text-center text-xs font-bold text-foreground">
                  PIN Pengaman Anak
                </Label>
                <Input
                  id="exit-pin"
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                  placeholder="••••"
                  className="h-12 rounded-xl border-border bg-card text-center text-xl font-bold tracking-widest"
                  autoFocus
                />
              </div>

              {error ? (
                <p
                  className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-center text-xs font-semibold text-red-800"
                  role="alert"
                >
                  {error}
                </p>
              ) : null}

              <Button
                type="submit"
                disabled={isPending}
                className="h-11 w-full cursor-pointer rounded-xl font-bold"
              >
                {isPending ? "Memverifikasi PIN..." : "Konfirmasi Keluar"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </header>
  );
}
