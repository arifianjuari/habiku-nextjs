"use client";

import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type LoadErrorStateProps = {
  /** Apa yang gagal dimuat, mis. "data Misi". */
  what?: string;
  onRetry: () => void;
  isRetrying?: boolean;
  className?: string;
};

/**
 * Tampilan saat data gagal dimuat. Sengaja beda dari empty state:
 * ortu harus tahu datanya tidak terbaca, bukan kosong.
 */
export function LoadErrorState({
  what = "data",
  onRetry,
  isRetrying = false,
  className,
}: LoadErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-8 text-center",
        className,
      )}
    >
      <div className="flex size-11 items-center justify-center rounded-2xl bg-red-100 text-red-700">
        <AlertTriangle className="size-5" aria-hidden />
      </div>
      <div className="space-y-1">
        <p className="font-heading text-sm font-bold text-foreground">Gagal memuat {what}</p>
        <p className="text-xs text-muted-foreground text-pretty">
          Data Anda tetap aman. Periksa koneksi internet, lalu coba lagi. Jika masih gagal,
          kemungkinan ada gangguan di server.
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        className="min-h-11 gap-2 rounded-xl"
        onClick={onRetry}
        disabled={isRetrying}
      >
        <RotateCw className={cn("size-4", isRetrying && "animate-spin")} aria-hidden />
        {isRetrying ? "Memuat ulang…" : "Coba lagi"}
      </Button>
    </div>
  );
}
