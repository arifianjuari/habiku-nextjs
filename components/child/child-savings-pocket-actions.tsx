"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowDownToLine, ArrowUpFromLine, Lock } from "lucide-react";
import { depositToSavingsAction, requestSavingsWithdrawAction } from "@/app/child/savings/actions";
import type { SavingsPocketWithBalance } from "@/lib/savings/types";
import { Input } from "@/components/ui/input";
import { kidButtonClass } from "@/components/child/ui/kid-ui";
import { formatEnergy } from "@/lib/energy/format-energy";
import { cn } from "@/lib/utils";

type Mode = "deposit" | "withdraw";

type Props = {
  pocket: SavingsPocketWithBalance;
  walletBalance: number;
  onSuccess: () => void;
};

/** Satu panel untuk Nabung dan Ambil, supaya halaman tidak penuh formulir. */
export function ChildSavingsPocketActions({ pocket, walletBalance, onSuccess }: Props) {
  const [mode, setMode] = useState<Mode>("deposit");
  const [amountText, setAmountText] = useState("");
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const available = Math.max(0, pocket.balance - pocket.reserved);
  const termFull = pocket.pocket_type === "term" && pocket.balance > 0;
  const canDeposit = !termFull && walletBalance > 0;
  const canWithdraw = !pocket.is_locked && available > 0;
  const max = mode === "deposit" ? walletBalance : available;
  const enabled = mode === "deposit" ? canDeposit : canWithdraw;

  const switchMode = (next: Mode) => {
    setMode(next);
    setAmountText("");
    setFeedback(null);
  };

  const submit = () => {
    setFeedback(null);
    const amount = Number(amountText);
    if (!Number.isInteger(amount) || amount < 1) {
      setFeedback({ ok: false, text: "Tulis jumlah energi, minimal 1." });
      return;
    }
    if (amount > max) {
      setFeedback({
        ok: false,
        text:
          mode === "deposit"
            ? `Dompetmu cuma ${formatEnergy(max)} ⚡.`
            : `Yang bisa diambil cuma ${formatEnergy(max)} ⚡.`,
      });
      return;
    }
    startTransition(async () => {
      try {
        const res =
          mode === "deposit"
            ? await depositToSavingsAction(pocket.id, amount)
            : await requestSavingsWithdrawAction(pocket.id, amount, note);
        if (res.error) {
          setFeedback({ ok: false, text: res.error });
          toast.error(res.error);
          return;
        }
        const text =
          mode === "deposit"
            ? `Hore! ${formatEnergy(amount)} ⚡ masuk ke ${pocket.name}.`
            : `${formatEnergy(amount)} ⚡ kembali ke dompet.`;
        setFeedback({ ok: true, text });
        toast.success(text);
        setAmountText("");
        setNote("");
        onSuccess();
      } catch {
        const text = "Gagal. Periksa koneksi lalu coba lagi.";
        setFeedback({ ok: false, text });
        toast.error(text);
      }
    });
  };

  const disabledReason =
    mode === "deposit"
      ? termFull
        ? "Deposito ini sudah terisi. Minta Papa/Mama membuat deposito baru kalau mau menabung lagi."
        : walletBalance < 1
          ? "Dompetmu masih kosong. Selesaikan misi dulu, ya!"
          : null
      : pocket.is_locked
        ? "Kantong ini masih terkunci, jadi belum bisa diambil."
        : available < 1
          ? "Belum ada energi yang bisa diambil dari kantong ini."
          : null;

  return (
    <section
      className="rounded-[1.75rem] border-2 border-[#F0E4D3] bg-white p-4 shadow-[0_4px_0_#F0E4D3]"
      aria-label="Nabung atau ambil energi"
    >
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-stone-100 p-1" role="tablist" aria-label="Pilih aksi">
        {(
          [
            { id: "deposit", label: "Nabung", icon: ArrowDownToLine },
            { id: "withdraw", label: "Ambil", icon: ArrowUpFromLine },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            onClick={() => switchMode(id)}
            className={cn(
              "flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl font-kid text-base font-semibold transition-colors",
              mode === id ? "bg-white text-stone-900 shadow-sm" : "text-stone-600 hover:text-stone-900",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </button>
        ))}
      </div>

      {disabledReason ? (
        <p className="mt-4 flex items-start gap-2 rounded-2xl bg-amber-50 px-3 py-3 text-sm text-amber-900">
          {pocket.is_locked && mode === "withdraw" ? <Lock className="mt-0.5 size-4 shrink-0" aria-hidden /> : null}
          {disabledReason}
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-stone-600">
            {mode === "deposit"
              ? `Dari dompet (ada ⚡ ${formatEnergy(walletBalance)}) ke ${pocket.name}.`
              : `Dari ${pocket.name} kembali ke dompet. Bisa diambil ⚡ ${formatEnergy(available)}.`}
          </p>
          <label htmlFor={`pocket-amount-${pocket.id}`} className="sr-only">
            Jumlah energi
          </label>
          <div className="relative">
            <span aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-2xl">
              ⚡
            </span>
            <Input
              id={`pocket-amount-${pocket.id}`}
              type="number"
              inputMode="numeric"
              min={1}
              max={max}
              placeholder="0"
              value={amountText}
              onChange={(e) => {
                setAmountText(e.target.value);
                setFeedback(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  submit();
                }
              }}
              className="h-14 rounded-2xl border-2 pl-12 font-kid text-2xl font-semibold tabular-nums"
            />
          </div>
          <div className="flex gap-2">
            {[
              { label: "¼", value: Math.floor(max / 4) },
              { label: "½", value: Math.floor(max / 2) },
              { label: "Semua", value: max },
            ]
              .filter((option) => option.value >= 1)
              .map((option) => (
                <button
                  key={option.label}
                  type="button"
                  onClick={() => {
                    setAmountText(String(option.value));
                    setFeedback(null);
                  }}
                  className="min-h-11 flex-1 cursor-pointer rounded-xl border-2 border-[#F0E4D3] bg-white px-2 text-sm font-semibold text-stone-700 hover:bg-stone-50"
                >
                  {option.label}
                </button>
              ))}
          </div>
          {mode === "withdraw" ? (
            <Input
              placeholder="Untuk apa? (boleh dikosongkan)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
              className="h-12 rounded-2xl border-2 text-base"
              aria-label="Catatan untuk Papa/Mama"
            />
          ) : null}
          <button
            type="button"
            disabled={isPending || !enabled}
            onClick={submit}
            className={kidButtonClass(mode === "deposit" ? "violet" : "amber", { block: true, size: "lg" })}
          >
            {isPending ? "Sebentar…" : mode === "deposit" ? "Nabung sekarang" : "Ambil ke dompet"}
          </button>
        </div>
      )}

      {feedback ? (
        <p
          role="status"
          className={cn("mt-3 text-sm font-semibold", feedback.ok ? "text-emerald-700" : "text-red-700")}
        >
          {feedback.text}
        </p>
      ) : null}
    </section>
  );
}
