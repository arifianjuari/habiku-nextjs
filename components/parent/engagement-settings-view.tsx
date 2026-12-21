"use client";

import { useState, useTransition } from "react";
import { PaSwitch } from "@/components/parent/ui/pa-ui";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { PiggyBank, Coins, Zap } from "lucide-react";
import { ParentPageHeaderSync } from "@/components/layout/parent-page-header-context";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  DEFAULT_ENERGY_RATE_IDR,
  MAX_ENERGY_RATE_IDR,
  MIN_ENERGY_RATE_IDR,
  formatRupiah,
  parseEnergyRateIdr,
} from "@/lib/energy";
import { updateFamilySettingsAction } from "@/app/parent/settings/engagement/actions";
import {
  ANNUAL_INTEREST_ABS_MAX_BPS,
  DEFAULT_FAMILY_MAX_ANNUAL_INTEREST_BPS,
  bpsToPercentInputValue,
  parseInterestPercentInput,
  sanitizeInterestPercentInput,
} from "@/lib/savings/interest";
import { WebPushSubscriber } from "@/components/shared/web-push-subscriber";

interface EngagementSettingsViewProps {
  initialSettings: {
    family_id: string;
    micro_anim_enabled: boolean;
    daily_tip_enabled: boolean;
    family_garden_enabled: boolean;
    savings_enabled: boolean;
    goal_save_enabled?: boolean;
    savings_interest_enabled?: boolean;
    max_annual_interest_bps?: number;
    gold_savings_enabled?: boolean;
    energy_rate_idr?: number;
  };
}

function SettingsSwitch({
  checked,
  onToggle,
  label,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
  accent?: "emerald" | "violet";
}) {
  return (
    <PaSwitch checked={checked} onCheckedChange={onToggle} aria-label={label} className="-my-2 -mr-2" />
  );
}

export function EngagementSettingsView({ initialSettings }: EngagementSettingsViewProps) {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  const [microAnim, setMicroAnim] = useState(initialSettings.micro_anim_enabled);
  const [dailyTip, setDailyTip] = useState(initialSettings.daily_tip_enabled);
  const [familyGarden, setFamilyGarden] = useState(initialSettings.family_garden_enabled);
  const [savingsEnabled, setSavingsEnabled] = useState(
    initialSettings.savings_enabled ?? true,
  );
  const [goalSaveEnabled, setGoalSaveEnabled] = useState(
    initialSettings.goal_save_enabled ?? true,
  );
  const [savingsInterestEnabled, setSavingsInterestEnabled] = useState(
    initialSettings.savings_interest_enabled ?? true,
  );
  const initialMaxInterestBps =
    initialSettings.max_annual_interest_bps ?? DEFAULT_FAMILY_MAX_ANNUAL_INTEREST_BPS;
  const [maxInterestPct, setMaxInterestPct] = useState(
    bpsToPercentInputValue(initialMaxInterestBps) || "0",
  );
  const parsedMaxInterest = parseInterestPercentInput(maxInterestPct, ANNUAL_INTEREST_ABS_MAX_BPS);
  const [goldSavingsEnabled, setGoldSavingsEnabled] = useState(
    initialSettings.gold_savings_enabled ?? false,
  );

  const initialRate = initialSettings.energy_rate_idr ?? DEFAULT_ENERGY_RATE_IDR;
  const [energyRateInput, setEnergyRateInput] = useState(String(initialRate));
  const parsedRate = parseEnergyRateIdr(energyRateInput);
  const rateChanged = parsedRate !== null && parsedRate !== initialRate;

  const handleSave = () => {
    if (parsedRate === null) {
      toast.error(
        `Kurs energi harus angka bulat ${formatRupiah(MIN_ENERGY_RATE_IDR)}–${formatRupiah(MAX_ENERGY_RATE_IDR)}.`,
      );
      return;
    }
    if (!parsedMaxInterest.ok) {
      toast.error(parsedMaxInterest.error);
      return;
    }
    const maxAnnualInterestBps = parsedMaxInterest.bps;
    startTransition(async () => {
      const res = await updateFamilySettingsAction({
        microAnimEnabled: microAnim,
        dailyTipEnabled: dailyTip,
        familyGardenEnabled: familyGarden,
        savingsEnabled,
        goalSaveEnabled,
        savingsInterestEnabled,
        maxAnnualInterestBps,
        goldSavingsEnabled,
        energyRateIdr: parsedRate,
      });

      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success("Pengaturan keterlibatan berhasil disimpan! 🎯");
        if (res && "warning" in res && res.warning) toast.warning(res.warning);
        void queryClient.invalidateQueries({ queryKey: ["parent"] });
        void queryClient.invalidateQueries({ queryKey: ["child"] });
      }
    });
  };

  return (
    <div className="space-y-4">
      <ParentPageHeaderSync
        title="Fitur keluarga"
        description="Atur kurs energi, tabungan, emas, dan tampilan keluarga."
        backHref="/parent/settings"
        backLabel="Kembali ke pengaturan"
      />

      <Card className="ring-0 border border-border rounded-xl bg-white overflow-hidden">
        <CardContent className="p-4 space-y-4">
          <div className="space-y-3 pb-4 border-b border-border">
            <div className="space-y-1">
              <Label
                htmlFor="energy-rate-idr"
                className="text-sm font-semibold text-foreground flex items-center gap-1.5"
              >
                <Zap className="h-4 w-4 text-amber-500 fill-amber-400" aria-hidden />
                Kurs energi keluarga
              </Label>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Energi adalah uang anak. Tentukan nilai rupiah untuk 1 ⚡. Kurs ini juga dipakai
                untuk menghitung harga emas.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-sm font-semibold text-foreground/80">1 ⚡ = Rp</span>
              <Input
                id="energy-rate-idr"
                type="number"
                inputMode="numeric"
                min={MIN_ENERGY_RATE_IDR}
                max={MAX_ENERGY_RATE_IDR}
                step={1}
                value={energyRateInput}
                onChange={(e) => setEnergyRateInput(e.target.value)}
                aria-invalid={parsedRate === null}
                className="h-10 rounded-xl tabular-nums"
              />
            </div>
            {parsedRate === null ? (
              <p className="text-[11px] font-semibold text-rose-600">
                Isi angka bulat antara {formatRupiah(MIN_ENERGY_RATE_IDR)} dan{" "}
                {formatRupiah(MAX_ENERGY_RATE_IDR)}.
              </p>
            ) : rateChanged ? (
              <p className="rounded-lg bg-primary/5 px-2.5 py-1.5 text-[11px] font-medium text-amber-900 text-pretty">
                Mengubah kurs ikut mengubah nilai rupiah semua energi anak yang sudah ada. Contoh:
                100 ⚡ kini bernilai {formatRupiah(100 * parsedRate)} (sebelumnya{" "}
                {formatRupiah(100 * initialRate)}). Harga emas dihitung ulang saat disimpan.
              </p>
            ) : null}
          </div>

          <div className="flex items-start justify-between gap-4 py-2 border-b border-border">
            <div className="space-y-0.5 max-w-[80%]">
              <span className="text-xs font-semibold text-foreground block">
                Animasi Selebrasi Mikro
              </span>
              <span className="text-[11px] text-muted-foreground block leading-relaxed">
                Aktifkan efek semburan partikel emas saat misi disetujui.
              </span>
            </div>
            <SettingsSwitch label="Animasi Selebrasi Mikro" checked={microAnim} onToggle={() => setMicroAnim(!microAnim)} />
          </div>

          <div className="flex items-start justify-between gap-4 py-2 border-b border-border">
            <div className="space-y-0.5 max-w-[80%]">
              <span className="text-xs font-semibold text-foreground block">
                Tip Pengasuhan Harian
              </span>
              <span className="text-[11px] text-muted-foreground block leading-relaxed">
                Kutipan parenting edukatif di beranda anak.
              </span>
            </div>
            <SettingsSwitch label="Tip Pengasuhan Harian" checked={dailyTip} onToggle={() => setDailyTip(!dailyTip)} />
          </div>

          <div className="flex items-start justify-between gap-4 py-2 border-b border-border">
            <div className="space-y-0.5 max-w-[80%]">
              <span className="text-xs font-semibold text-foreground block">Kebun Energi</span>
              <span className="text-[11px] text-muted-foreground block leading-relaxed">
                Galeri piala & target selesai di beranda anak.
              </span>
            </div>
            <SettingsSwitch label="Kebun Energi"
              checked={familyGarden}
              onToggle={() => setFamilyGarden(!familyGarden)}
            />
          </div>

          <div className="flex items-start justify-between gap-4 py-2 border-b border-border">
            <div className="space-y-0.5 max-w-[80%]">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <PiggyBank className="h-4 w-4 text-primary" aria-hidden />
                Tabungan digital (Kantong)
              </span>
              <span className="text-[11px] text-muted-foreground block leading-relaxed">
                Menu Tabungan untuk ortu dan anak. Nonaktifkan jika keluarga belum siap.
              </span>
            </div>
            <SettingsSwitch label="Tabungan digital (Kantong)"
              checked={savingsEnabled}
              onToggle={() => setSavingsEnabled(!savingsEnabled)}
              accent="violet"
            />
          </div>

          <div className="flex items-start justify-between gap-4 py-2 border-b border-border">
            <div className="space-y-0.5 max-w-[80%]">
              <span className="text-xs font-semibold text-foreground block">
                Tabung dari Target Hadiah
              </span>
              <span className="text-[11px] text-muted-foreground block leading-relaxed">
                Saat target penuh, anak bisa memilih menabung energi ke kantong (bukan langsung
                selesai).
              </span>
            </div>
            <SettingsSwitch label="Tabung dari Target Hadiah"
              checked={goalSaveEnabled}
              onToggle={() => setGoalSaveEnabled(!goalSaveEnabled)}
              accent="violet"
            />
          </div>

          <div className="flex items-start justify-between gap-4 py-2 border-b border-border">
            <div className="space-y-0.5 max-w-[80%]">
              <span className="text-xs font-semibold text-foreground block">Bunga Tabungan</span>
              <span className="text-[11px] text-muted-foreground block leading-relaxed">
                Akrual bunga bulanan pada saldo kantong sesuai pengaturan ortu.
              </span>
            </div>
            <SettingsSwitch label="Bunga Tabungan"
              checked={savingsInterestEnabled}
              onToggle={() => setSavingsInterestEnabled(!savingsInterestEnabled)}
              accent="violet"
            />
          </div>

          {savingsInterestEnabled ? (
            <div className="space-y-1.5 py-2 border-b border-border">
              <Label htmlFor="max-annual-interest" className="text-xs font-semibold text-foreground">
                Batas bunga kantong (%/tahun)
              </Label>
              <Input
                id="max-annual-interest"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={maxInterestPct}
                onChange={(e) =>
                  setMaxInterestPct((prev) => sanitizeInterestPercentInput(e.target.value, prev))
                }
                aria-invalid={!parsedMaxInterest.ok}
                className="h-10 rounded-xl tabular-nums"
              />
              <p className="text-[11px] text-muted-foreground leading-relaxed text-pretty">
                Bank di Indonesia: tabungan ±1–3%/tahun, deposito ±3,5–5%/tahun. Maksimal{" "}
                {ANNUAL_INTEREST_ABS_MAX_BPS / 100}%. Kantong yang bunganya di atas batas ikut
                diturunkan saat disimpan.
              </p>
              {!parsedMaxInterest.ok ? (
                <p className="text-[11px] font-semibold text-rose-600">{parsedMaxInterest.error}</p>
              ) : null}
            </div>
          ) : null}

          <div className="flex items-start justify-between gap-4 py-2">
            <div className="space-y-0.5 max-w-[80%]">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Coins className="h-4 w-4 text-amber-500" aria-hidden />
                Tabung Emas
              </span>
              <span className="text-[11px] text-muted-foreground block leading-relaxed">
                Anak bisa beli/jual emas virtual dengan energi; ortu tentukan harga beli dan jual.
              </span>
            </div>
            <SettingsSwitch label="Tabung Emas"
              checked={goldSavingsEnabled}
              onToggle={() => setGoldSavingsEnabled(!goldSavingsEnabled)}
              accent="violet"
            />
          </div>
        </CardContent>
      </Card>

      <WebPushSubscriber />

      <Button
        onClick={handleSave}
        disabled={isPending}
        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold h-12 rounded-xl cursor-pointer"
      >
        {isPending ? "Menyimpan Setelan..." : "Simpan Pengaturan Keterlibatan"}
      </Button>
    </div>
  );
}
