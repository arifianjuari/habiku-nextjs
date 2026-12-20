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
  /** Transaksi tabungan yang memakai baris ini (setor, tarik, bunga). */
  savings_tx?: LedgerSavingsTxInfo | LedgerSavingsTxInfo[] | null;
};

type LedgerSavingsTxInfo = {
  /** null = penarikan oleh anak. */
  withdraw_origin: "parent_cancel_term" | "parent_delete_pocket" | "parent_purchase" | null;
  note: string | null;
  pocket: { name: string } | { name: string }[] | null;
};

function savingsTxInfo(entry: LedgerEntryRow): LedgerSavingsTxInfo | null {
  const value = entry.savings_tx;
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function pocketLabel(info: LedgerSavingsTxInfo | null): string | null {
  const pocket = info?.pocket;
  const name = Array.isArray(pocket) ? pocket[0]?.name : pocket?.name;
  return name ? `«${name}»` : null;
}

/** Alasan yang ditulis ortu saat membatalkan deposito ("Deposito dibatalkan ortu: <alasan>"). */
function cancelReason(note: string | null): string | null {
  const prefix = "Deposito dibatalkan ortu: ";
  return note?.startsWith(prefix) ? note.slice(prefix.length) : null;
}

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
    const pocket = pocketLabel(savingsTxInfo(entry));
    return {
      title: "Setor ke Tabungan",
      desc: pocket ? `Energi dipindah ke kantong ${pocket}` : "Energi dipindah ke kantong tabungan",
      amountSign: "-",
      color: "text-violet-600 bg-violet-50 border-violet-100",
      pointsColor: "text-violet-700",
    };
  }
  if (entry.type === "savings_withdraw") {
    const info = savingsTxInfo(entry);
    const pocket = pocketLabel(info);
    if (info?.withdraw_origin === "parent_cancel_term") {
      const reason = cancelReason(info.note);
      return {
        title: "Deposito Dibatalkan Ortu",
        desc: `${pocket ?? "Deposito"} dibuka sebelum jatuh tempo; isinya kembali ke dompet${
          reason ? ` · Alasan: ${reason}` : ""
        }`,
        amountSign: "+",
        color: "text-amber-700 bg-amber-50 border-amber-200",
        pointsColor: "text-amber-700",
      };
    }
    if (info?.withdraw_origin === "parent_delete_pocket") {
      return {
        title: "Deposito Ditutup Ortu",
        desc: pocket
          ? `Kantong ${pocket} dihapus; sisa saldonya kembali ke dompet`
          : "Kantong dihapus; sisa saldonya kembali ke dompet",
        amountSign: "+",
        color: "text-amber-700 bg-amber-50 border-amber-200",
        pointsColor: "text-amber-700",
      };
    }
    if (info?.withdraw_origin === "parent_purchase") {
      return {
        title: "Tarik untuk Dibelikan",
        desc: pocket ? `Dari kantong ${pocket}, lalu dibelanjakan ortu` : "Lalu dibelanjakan ortu",
        amountSign: "+",
        color: "text-violet-600 bg-violet-50 border-violet-100",
        pointsColor: "text-violet-700",
      };
    }
    return {
      title: "Tarik dari Tabungan",
      desc: pocket
        ? `Dari kantong ${pocket} ke dompet${info?.note ? ` · ${info.note}` : ""}`
        : "Energi kembali ke dompet",
      amountSign: "+",
      color: "text-violet-600 bg-violet-50 border-violet-100",
      pointsColor: "text-violet-700",
    };
  }
  if (entry.type === "savings_interest") {
    const pocket = pocketLabel(savingsTxInfo(entry));
    return {
      title: "Bunga Tabungan",
      desc: pocket ? `Bunga kantong ${pocket}` : "Bunga dari kantong tabungan",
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
