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

  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-white px-4 py-3">
      <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-primary">Mode Anak</p>
          <p className="truncate font-heading text-lg font-semibold text-foreground">
            {hasMounted ? (profileName ?? "Anak") : "Anak"}
          </p>
        </div>

        <Dialog
          open={isOpen}
          onOpenChange={(open) => {
            setIsOpen(open);
            setError(null);
            setPin("");
          }}
        >
          <DialogTrigger className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border border-primary/20 bg-white px-3 text-xs font-semibold text-foreground transition-colors hover:bg-primary/5 active:bg-primary/10">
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
