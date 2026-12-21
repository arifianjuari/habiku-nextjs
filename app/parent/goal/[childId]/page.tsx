import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/get-session-context";
import { createClient } from "@/lib/supabase/server";
import { fetchEnergySummaryByProfile } from "@/lib/energy/energy-summary";
import { ChildDetailView } from "@/components/parent/child-detail-view";
import { buildEnergyBreakdown, fetchHoldingsByProfile } from "@/lib/parent/parent-home-data";

type PageProps = {
  params: Promise<{ childId: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { childId } = await params;
  const supabase = await createClient();

  const { data: child } = await supabase
    .from("child_profiles")
    .select("name")
    .eq("id", childId)
    .maybeSingle();

  return {
    title: child ? `Kemajuan RPG ${child.name} — Habiku` : "Kemajuan Anak",
    robots: { index: false },
  };
}

export default async function ChildDetailPage({ params }: PageProps) {
  const { childId } = await params;
  const context = await getSessionContext();

  if (!context) {
    redirect("/login");
  }

  const { family } = context;
  const supabase = await createClient();

  // 1. Fetch child profile & ensure it belongs to the logged-in family
  const { data: child, error: childError } = await supabase
    .from("child_profiles")
    .select("*")
    .eq("id", childId)
    .eq("family_id", family.id)
    .maybeSingle();

  if (childError || !child) {
    redirect("/parent");
  }

  const [ledgerResult, streaksResult, goalsResult, energyByProfile, holdingsByProfile, settingsResult] =
    await Promise.all([
    supabase
      .from("point_ledger")
      .select(`
      id,
      profile_id,
      amount,
      type,
      created_at,
      energy_purchase:energy_purchases!energy_purchases_spend_ledger_id_fkey(title, pocket_name, note),
      savings_tx:savings_transactions!savings_transactions_ledger_id_fkey(withdraw_origin, note, pocket:savings_pockets(name)),
      task_history(
        notes,
        task:tasks(
          title,
          category
        )
      )
    `)
      .eq("profile_id", childId)
      // Pindah dompet ↔ target berjumlah nol; tidak mengubah total energi anak.
      .neq("type", "transfer")
      .order("created_at", { ascending: false }),
    supabase.from("streaks").select("*").eq("profile_id", childId),
    supabase
      .from("goals")
      .select("*")
      .eq("profile_id", childId)
      .order("created_at", { ascending: false }),
    fetchEnergySummaryByProfile(supabase, [childId]),
    fetchHoldingsByProfile(supabase, [childId]),
    supabase
      .from("family_settings")
      .select("gold_buy_price_energy")
      .eq("family_id", family.id)
      .maybeSingle(),
  ]);

  const ledgerEntries = (ledgerResult.data || []) as any[];
  const streaks = streaksResult.data || [];
  const goals = goalsResult.data || [];

  // Sama dengan kartu anak di Beranda: dompet + target + tabungan + nilai emas.
  // Saldo dihitung lewat fungsi DB, bukan menjumlah riwayat (terpotong di max_rows).
  const breakdown = buildEnergyBreakdown(
    energyByProfile.get(childId),
    holdingsByProfile.get(childId),
    Number(settingsResult.data?.gold_buy_price_energy ?? 0),
  );

  return (
    <ChildDetailView
      child={child}
      ledgerEntries={ledgerEntries}
      streaks={streaks}
      goals={goals}
      breakdown={breakdown}
    />
  );
}
