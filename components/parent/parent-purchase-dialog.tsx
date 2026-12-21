"use client";

import { useMemo, useState, useTransition } from "react";
import { formatEnergy } from "@/lib/energy/format-energy";
import { toast } from "sonner";
import { Lock, Wallet } from "lucide-react";
import type { SavingsPocketWithBalance } from "@/lib/savings/types";
import { resolveSavingsPocketEmoji } from "@/lib/savings/pocket-emoji";
import { recordParentPurchaseAction } from "@/app/parent/savings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/** null = dompet. */
type PurchaseSource = string | null;

type ParentPurchaseDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profileId: string;
  childName: string;
  /** Pilihan anak (ditampilkan bila lebih dari satu). */
  childOptions: { id: string; name: string }[];
  onProfileChange: (profileId: string) => void;
  walletBalance: number;
  pockets: SavingsPocketWithBalance[];
  /** Dipanggil setelah tercatat, untuk memperbarui saldo di layar. */
  onRecorded: (source: PurchaseSource, amount: number) => void;
};

function pocketAvailable(pocket: SavingsPocketWithBalance): number {
  return Math.max(0, pocket.balance - pocket.reserved);
}

function defaultSource(pockets: SavingsPocketWithBalance[]): PurchaseSource {
  const usable = pockets.find((p) => !p.is_locked && pocketAvailable(p) > 0);
  return usable?.id ?? null;
}

/**
 * Cara pintas: ortu mencatat barang yang dibelikan untuk anak, dibayar dari
 * satu kantong tabungan (tidak terkunci) atau dari dompet. Langsung tercatat,
 * anak diberi tahu, dan masuk buku besar sebagai "Dibelikan".
 */
export function ParentPurchaseDialog({
  open,
  onOpenChange,
  ...formProps
}: ParentPurchaseDialogProps) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-xl sm:max-w-md">
        {/* DialogContent dilepas saat tertutup, jadi isian form selalu mulai bersih saat dibuka. */}
        <PurchaseForm
          {...formProps}
          onClose={() => onOpenChange(false)}
          onBusyChange={setBusy}
        />
      </DialogContent>
    </Dialog>
  );
}

type PurchaseFormProps = Omit<
  ParentPurchaseDialogProps,
  "open" | "onOpenChange"
> & {
  onClose: () => void;
  onBusyChange: (busy: boolean) => void;
};

function PurchaseForm({
  onClose,
  onBusyChange,
  profileId,
  childName,
  childOptions,
  onProfileChange,
  walletBalance,
  pockets,
  onRecorded,
}: PurchaseFormProps) {
  // Pilihan sumber berlaku untuk anak yang sedang dipilih; ganti anak → kembali ke default.
  const [sourceChoice, setSourceChoice] = useState<{
    profileId: string;
    source: PurchaseSource;
  }>(() => ({ profileId, source: defaultSource(pockets) }));
  const source =
    sourceChoice.profileId === profileId
      ? sourceChoice.source
      : defaultSource(pockets);
  const setSource = (next: PurchaseSource) =>
    setSourceChoice({ profileId, source: next });
  const [title, setTitle] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [note, setNote] = useState("");
  const [isPending, startTransition] = useTransition();

  const selectedPocket = useMemo(
    () => (source ? (pockets.find((p) => p.id === source) ?? null) : null),
    [pockets, source],
  );
  const available = selectedPocket
    ? pocketAvailable(selectedPocket)
    : Math.max(0, walletBalance);
  const amount = Number.parseInt(amountInput, 10);
  const amountValid = Number.isInteger(amount) && amount >= 1;
  const overLimit = amountValid && amount > available;
  const canSubmit =
    title.trim().length > 0 && amountValid && !overLimit && !isPending;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onBusyChange(true);
    startTransition(async () => {
      const res = await recordParentPurchaseAction({
        profileId,
        title: title.trim(),
        amount,
        pocketId: source,
        note,
      });
      onBusyChange(false);
      if ("error" in res && res.error) {
        toast.error(res.error);
        return;
      }
      onRecorded(source, amount);
      toast.success(
        `Tercatat: ${title.trim()} · ${formatEnergy(amount)} ⚡ dari ${
          selectedPocket ? `kantong «${selectedPocket.name}»` : "dompet"
        }. ${childName} diberi tahu.`,
      );
      onClose();
    });
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="text-base">
          Dibelikan untuk {childName}
        </DialogTitle>
        <DialogDescription className="text-xs text-pretty">
          Catat barang yang dibelikan dari energi {childName}. Langsung tercatat
          di riwayat dan {childName} mendapat notifikasi.
        </DialogDescription>
      </DialogHeader>

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        {childOptions.length > 1 ? (
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Untuk</Label>
            <div
              className="flex flex-wrap gap-1.5"
              role="radiogroup"
              aria-label="Pilih anak"
            >
              {childOptions.map((child) => (
                <button
                  key={child.id}
                  type="button"
                  role="radio"
                  aria-checked={child.id === profileId}
                  onClick={() => onProfileChange(child.id)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                    child.id === profileId
                      ? "border-primary/40 bg-primary/5 text-primary ring-1 ring-primary/40"
                      : "border-border text-muted-foreground hover:bg-muted/50",
                  )}
                >
                  {child.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="purchase-title" className="text-xs font-semibold">
            Barang yang dibelikan
          </Label>
          <Input
            id="purchase-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            maxLength={80}
            placeholder="Mis. Sepatu sekolah"
            className="h-10"
            autoFocus
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Dibayar dari</Label>
          <div
            className="grid gap-1.5"
            role="radiogroup"
            aria-label="Sumber energi"
          >
            {pockets.map((pocket) => {
              const pocketFree = pocketAvailable(pocket);
              const disabled = pocket.is_locked || pocketFree < 1;
              const selected = source === pocket.id;
              return (
                <button
                  key={pocket.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={disabled}
                  onClick={() => setSource(pocket.id)}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors",
                    selected
                      ? "border-primary/40 bg-primary/5 font-semibold ring-1 ring-primary/40"
                      : "border-border hover:bg-muted/50",
                    disabled &&
                      "cursor-not-allowed opacity-50 hover:bg-transparent",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span aria-hidden>
                      {resolveSavingsPocketEmoji(pocket.emoji)}
                    </span>
                    <span className="truncate font-semibold">{pocket.name}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 tabular-nums text-muted-foreground">
                    {pocket.is_locked ? (
                      <>
                        <Lock className="size-3" aria-hidden /> Terkunci
                      </>
                    ) : (
                      `${formatEnergy(pocketFree)} ⚡`
                    )}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              role="radio"
              aria-checked={source === null}
              disabled={walletBalance < 1}
              onClick={() => setSource(null)}
              className={cn(
                "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors",
                source === null
                  ? "border-primary bg-primary/5 font-semibold ring-1 ring-primary/20"
                  : "border-border hover:bg-muted/50",
                walletBalance < 1 &&
                  "cursor-not-allowed opacity-50 hover:bg-transparent",
              )}
            >
              <span className="flex items-center gap-2">
                <Wallet className="size-3.5 text-emerald-600" aria-hidden />
                <span className="font-semibold">Dompet</span>
              </span>
              <span className="tabular-nums text-muted-foreground">
                {formatEnergy(Math.max(0, walletBalance))} ⚡
              </span>
            </button>
          </div>
          {pockets.some((p) => p.is_locked) ? (
            <p className="text-[11px] text-muted-foreground">
              Deposito yang masih terkunci tidak bisa dipakai. Batalkan dulu lewat tombol gembok di kartu kantongnya; saldonya kembali ke dompet.
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="purchase-amount" className="text-xs font-semibold">
            Jumlah energi (⚡)
          </Label>
          <Input
            id="purchase-amount"
            inputMode="numeric"
            value={amountInput}
            onChange={(e) =>
              setAmountInput(e.target.value.replace(/[^0-9]/g, ""))
            }
            placeholder={available > 0 ? `Maks. ${formatEnergy(available)}` : "0"}
            className="h-10 tabular-nums"
            aria-invalid={overLimit}
          />
          <p
            className={cn(
              "text-[11px]",
              overLimit
                ? "font-semibold text-rose-600"
                : "text-muted-foreground",
            )}
          >
            {overLimit
              ? `Melebihi saldo yang tersedia (${formatEnergy(available)} ⚡).`
              : amountValid
                ? `Sisa setelah dibeli: ${formatEnergy(available - amount)} ⚡`
                : `Tersedia ${formatEnergy(available)} ⚡`}
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="purchase-note" className="text-xs font-semibold">
            Catatan{" "}
            <span className="font-normal text-muted-foreground">
              (opsional)
            </span>
          </Label>
          <Input
            id="purchase-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            placeholder="Mis. untuk tahun ajaran baru"
            className="h-10"
          />
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isPending}
          >
            Batal
          </Button>
          <Button type="submit" disabled={!canSubmit}>
            {isPending ? "Mencatat…" : "Catat pembelian"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
