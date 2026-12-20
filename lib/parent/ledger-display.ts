import type { LedgerType } from "@/lib/database/enums";

export type LedgerEntryRow = {
  id: string;
  profile_id: string;
  amount: number;
  type: LedgerType | string;
  created_at: string;
  task_history?: {
    notes: string | null;
    task?: {
      title: string;
      category: string;
    };
  } | null;
  /** Barang yang dibelikan ortu (type = purchase_spend). Objek atau array tergantung relasi PostgREST. */
  energy_purchase?: LedgerPurchaseInfo | LedgerPurchaseInfo[] | null;
};

type LedgerPurchaseInfo = {
  title: string;
  pocket_name: string | null;
  note: string | null;
};

function purchaseInfo(entry: LedgerEntryRow): LedgerPurchaseInfo | null {
  const value = entry.energy_purchase;
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export type LedgerDisplayDetail = {
  title: string;
  desc: string;
  amountSign: "+" | "-";
  color: string;
  pointsColor: string;
};

export function getLedgerDisplayDetail(entry: LedgerEntryRow): LedgerDisplayDetail {
  if (entry.type === "earn") {
    const taskTitle = entry.task_history?.task?.title || "Misi Selesai";
    return {
      title: taskTitle,
      desc: "Misi disetujui orang tua",
      amountSign: "+",
      color: "text-emerald-600 bg-emerald-50 border-emerald-100",
      pointsColor: "text-emerald-700",
    };
  }
  if (entry.type === "spend") {
    return {
      title: "Penebusan Hadiah",
      desc: "Energi dibelanjakan untuk target",
      amountSign: "-",
      color: "text-rose-600 bg-rose-50 border-rose-100",
      pointsColor: "text-rose-700",
    };
  }
  if (entry.type === "bonus_checkin") {
    return {
      title: "Bonus Check-in Harian",
      desc: "Kehadiran harian anak",
      amountSign: "+",
      color: "text-amber-600 bg-amber-50 border-amber-100",
      pointsColor: "text-amber-700",
    };
  }
  if (entry.type === "savings_deposit") {
    return {
      title: "Setor ke Tabungan",
      desc: "Energi dipindah ke kantong tabungan",
      amountSign: "-",
      color: "text-violet-600 bg-violet-50 border-violet-100",
      pointsColor: "text-violet-700",
    };
  }
  if (entry.type === "savings_withdraw") {
    return {
      title: "Tarik dari Tabungan",
      desc: "Energi kembali ke dompet",
      amountSign: "+",
      color: "text-violet-600 bg-violet-50 border-violet-100",
      pointsColor: "text-violet-700",
    };
  }
  if (entry.type === "savings_interest") {
    return {
      title: "Bunga Tabungan",
      desc: "Bunga bulanan dari kantong tabungan",
      amountSign: "+",
      color: "text-emerald-600 bg-emerald-50 border-emerald-100",
      pointsColor: "text-emerald-700",
    };
  }
  if (entry.type === "goal_redeem_spend") {
    return {
      title: "Klaim Hadiah Target",
      desc: "Energi keluar: hadiah diberikan ortu",
      amountSign: "-",
      color: "text-rose-600 bg-rose-50 border-rose-100",
      pointsColor: "text-rose-700",
    };
  }
  if (entry.type === "purchase_spend") {
    const info = purchaseInfo(entry);
    return {
      title: info ? `Dibelikan: ${info.title}` : "Dibelikan Ortu",
      desc: info?.pocket_name
        ? `Dari kantong «${info.pocket_name}»${info.note ? ` · ${info.note}` : ""}`
        : `Dari dompet${info?.note ? ` · ${info.note}` : ""}`,
      amountSign: "-",
      color: "text-rose-600 bg-rose-50 border-rose-100",
      pointsColor: "text-rose-700",
    };
  }
  if (entry.type === "gold_buy") {
    return {
      title: "Beli Emas",
      desc: "Energi dipindah dari dompet ke emas",
      amountSign: "-",
      color: "text-amber-600 bg-amber-50 border-amber-100",
      pointsColor: "text-amber-700",
    };
  }
  if (entry.type === "gold_sell") {
    return {
      title: "Jual Emas",
      desc: "Energi kembali ke dompet",
      amountSign: "+",
      color: "text-amber-600 bg-amber-50 border-amber-100",
      pointsColor: "text-amber-700",
    };
  }
  if (entry.type === "transfer") {
    return {
      title: entry.amount >= 0 ? "Pindah Masuk" : "Pindah Keluar",
      desc: "Pindah energi antara dompet dan target",
      amountSign: entry.amount >= 0 ? "+" : "-",
      color: "text-slate-600 bg-slate-50 border-slate-200",
      pointsColor: "text-slate-700",
    };
  }
  return {
    title: "Penyesuaian Manual Ortu",
    desc: "Penyesuaian saldo energi",
    amountSign: entry.amount >= 0 ? "+" : "-",
    color: "text-slate-600 bg-slate-50 border-slate-200",
    pointsColor: entry.amount >= 0 ? "text-slate-700" : "text-rose-700",
  };
}

export function formatLedgerDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return (
      date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }) + " WIB"
    );
  } catch {
    return "Tanggal tidak valid";
  }
}
