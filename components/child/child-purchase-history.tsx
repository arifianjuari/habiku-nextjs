"use client";

import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import type { ChildPurchase } from "@/lib/savings/types";
import { Card, CardContent } from "@/components/ui/card";

const INITIAL_VISIBLE = 5;

function formatPurchaseDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Riwayat barang yang dibelikan Papa/Mama dari energi anak (kantong tabungan
 * atau dompet). Hanya tampil kalau pernah ada pembelian.
 */
export function ChildPurchaseHistory({ purchases }: { purchases: ChildPurchase[] }) {
  const [showAll, setShowAll] = useState(false);
  if (purchases.length === 0) return null;

  const visible = showAll ? purchases : purchases.slice(0, INITIAL_VISIBLE);
  const hidden = purchases.length - visible.length;

  return (
    <section aria-labelledby="child-purchase-history-title" className="space-y-2.5">
      <div className="flex items-center gap-2">
        <ShoppingBag className="size-4 text-rose-500" aria-hidden />
        <h3
          id="child-purchase-history-title"
          className="font-kid text-lg font-semibold text-stone-900"
        >
          Dibelikan Papa/Mama
        </h3>
      </div>
      <p className="text-xs text-muted-foreground text-pretty">
        Barang yang dibeli pakai energimu. Energinya sudah dipotong.
      </p>

      <Card className="overflow-hidden rounded-[1.75rem] border-2 border-[#F0E4D3] bg-white shadow-[0_4px_0_#F0E4D3]">
        <CardContent className="p-0">
          <ul className="divide-y divide-rose-50">
            {visible.map((p) => (
              <li key={p.id} className="flex items-start gap-3 px-4 py-3">
                <div className="mt-0.5 rounded-xl bg-rose-50 p-2">
                  <ShoppingBag className="size-4 text-rose-500" aria-hidden />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900">{p.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {p.pocket_name ? `Dari kantong «${p.pocket_name}»` : "Dari dompet"}
                    {" · "}
                    {formatPurchaseDate(p.created_at)}
                  </p>
                  {p.note ? (
                    <p className="mt-0.5 text-sm italic text-slate-500 text-pretty">
                      “{p.note}”
                    </p>
                  ) : null}
                </div>
                <p className="shrink-0 font-kid text-base font-semibold text-rose-600 tabular-nums">
                  −{p.amount}
                  <span className="ml-0.5 text-xs">⚡</span>
                </p>
              </li>
            ))}
          </ul>
          {hidden > 0 || showAll ? (
            <button
              type="button"
              className="w-full border-t border-rose-50 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50/60"
              onClick={() => setShowAll((v) => !v)}
            >
              {showAll ? "Tampilkan lebih sedikit" : `Lihat semua (${purchases.length})`}
            </button>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
}
