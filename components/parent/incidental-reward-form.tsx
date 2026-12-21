"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { giveIncidentalRewardAction } from "@/app/parent/engagement/actions";
import { TASK_CATEGORIES, type TaskCategory } from "@/lib/database/enums";
import type { ChildProfile, Goal } from "@/types/database";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChildTabSelector } from "@/components/parent/child-tab-selector";

const CATEGORY_LABELS: Record<TaskCategory, string> = {
  ibadah: "Ibadah",
  belajar: "Belajar",
  kebersihan: "Kebersihan",
  olahraga: "Olahraga",
  lainnya: "Lainnya",
};

function parseIncidentalAmount(raw: string): number {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  if (Number.isNaN(parsed)) return 0;
  return parsed;
}

type IncidentalRewardFormProps = {
  children: ChildProfile[];
  goalsByProfile: Record<string, Goal[]>;
  profileId: string;
  onProfileIdChange?: (childId: string) => void;
  onSuccess?: (result: { goal?: Goal }) => void;
  variant?: "card" | "plain";
};

export function IncidentalRewardForm({
  children,
  profileId,
  onProfileIdChange,
  onSuccess,
  variant = "card",
}: IncidentalRewardFormProps) {
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [category, setCategory] = useState<TaskCategory>("lainnya");
  const [amount, setAmount] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const showChildTabs = children.length > 1 && onProfileIdChange;

  const resetForm = () => {
    setTitle("");
    setNote("");
    setCategory("lainnya");
    setAmount(0);
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (amount <= 0) {
      setFormError("Isi jumlah energi minimal 1.");
      return;
    }

    startTransition(async () => {
      const res = await giveIncidentalRewardAction(profileId, title, note, category, amount);
      if (res?.error) {
        setFormError(res.error);
        toast.error(res.error);
        return;
      }
      toast.success("Reward insidental berhasil diberikan! 🎁");
      resetForm();
      onSuccess?.({});
    });
  };

  if (children.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Tambahkan profil anak terlebih dahulu.
      </p>
    );
  }

  const form = (
    <form onSubmit={handleSubmit} className="space-y-4">
      {showChildTabs ? (
        <ChildTabSelector
          profiles={children}
          activeChildId={profileId}
          onActiveChildIdChange={(id) => {
            onProfileIdChange?.(id);
          }}
        />
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="inc-title" className="text-xs font-semibold text-foreground">
          Judul apresiasi
        </Label>
        <Input
          id="inc-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          maxLength={80}
          placeholder="Contoh: Bantu adik tanpa diminta"
          className="h-11 rounded-lg border-border bg-white text-sm focus-visible:ring-ring"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="inc-note" className="text-xs font-semibold text-foreground">
          Catatan (opsional)
        </Label>
        <Input
          id="inc-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={200}
          placeholder="Detail singkat untuk anak"
          className="h-11 rounded-lg border-border bg-white text-sm focus-visible:ring-ring"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="inc-category" className="text-xs font-semibold text-foreground">
          Kategori
        </Label>
        <select
          id="inc-category"
          value={category}
          onChange={(e) => setCategory(e.target.value as TaskCategory)}
          className="h-11 w-full rounded-lg border border-border bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {TASK_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {CATEGORY_LABELS[cat]}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="inc-amount" className="text-xs font-semibold text-foreground">
          Energi ⚡
        </Label>
        <Input
          id="inc-amount"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={amount}
          onChange={(e) => setAmount(parseIncidentalAmount(e.target.value))}
          className="h-11 rounded-lg border-border bg-white text-sm focus-visible:ring-ring"
        />
        <p className="text-xs leading-relaxed text-muted-foreground">
          Masuk ke dompet anak. Anak sendiri yang memilih mau dipindah ke target, tabungan, atau dibiarkan.
        </p>
      </div>

      {formError ? (
        <p
          className="rounded-lg border border-red-100 bg-red-50 p-2.5 text-center text-xs font-semibold text-red-600"
          role="alert"
        >
          {formError}
        </p>
      ) : null}

      <Button
        type="submit"
        disabled={isPending}
        className="h-11 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 cursor-pointer"
      >
        {isPending ? "Memproses…" : "Berikan reward"}
      </Button>
    </form>
  );

  if (variant === "plain") {
    return form;
  }

  return (
    <Card className="ring-0 rounded-xl border-border bg-white">
      <CardContent className="space-y-4 p-4">{form}</CardContent>
    </Card>
  );
}
