import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Bahasa visual mode anak: kartu tebal bergaya mainan (bayangan bawah padat),
 * huruf bulat untuk judul dan angka, satu warna per jenis harta.
 * Hanya dipakai di /child — jangan dibawa ke halaman orang tua.
 */

export type KidTone = "green" | "amber" | "violet" | "rose" | "sky" | "gold" | "lime";

type ToneStyle = {
  /** Latar lembut untuk sumur ikon, chip, dan panel. */
  soft: string;
  /** Teks berwarna yang tetap kontras AA di atas putih dan `soft`. */
  text: string;
  /** Isi bilah progres dan titik legenda. */
  fill: string;
  /** Tombol utama: latar + teks + bayangan bawah. */
  button: string;
  /** Warna hex untuk SVG dan gaya sebaris. */
  hex: string;
};

export const KID_TONES: Record<KidTone, ToneStyle> = {
  green: {
    soft: "bg-emerald-50",
    text: "text-emerald-800",
    fill: "bg-emerald-500",
    button: "bg-emerald-600 text-white shadow-[0_4px_0_#047857] hover:bg-emerald-600/95",
    hex: "#10b981",
  },
  amber: {
    soft: "bg-amber-50",
    text: "text-amber-800",
    fill: "bg-amber-400",
    button: "bg-amber-400 text-amber-950 shadow-[0_4px_0_#d97706] hover:bg-amber-400/95",
    hex: "#f59e0b",
  },
  violet: {
    soft: "bg-violet-50",
    text: "text-violet-800",
    fill: "bg-violet-500",
    button: "bg-violet-600 text-white shadow-[0_4px_0_#5b21b6] hover:bg-violet-600/95",
    hex: "#8b5cf6",
  },
  rose: {
    soft: "bg-rose-50",
    text: "text-rose-800",
    fill: "bg-rose-500",
    button: "bg-rose-500 text-white shadow-[0_4px_0_#be123c] hover:bg-rose-500/95",
    hex: "#f43f5e",
  },
  sky: {
    soft: "bg-sky-50",
    text: "text-sky-800",
    fill: "bg-sky-500",
    button: "bg-sky-600 text-white shadow-[0_4px_0_#0369a1] hover:bg-sky-600/95",
    hex: "#0ea5e9",
  },
  gold: {
    soft: "bg-yellow-50",
    text: "text-yellow-800",
    fill: "bg-yellow-400",
    button: "bg-yellow-400 text-yellow-950 shadow-[0_4px_0_#ca8a04] hover:bg-yellow-400/95",
    hex: "#eab308",
  },
  lime: {
    soft: "bg-lime-50",
    text: "text-lime-800",
    fill: "bg-lime-500",
    button: "bg-lime-600 text-white shadow-[0_4px_0_#4d7c0f] hover:bg-lime-600/95",
    hex: "#84cc16",
  },
};

/** Kartu dasar: putih, sudut besar, garis krem, bayangan bawah padat. */
export function KidCard({
  className,
  children,
  ...props
}: ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "rounded-[1.75rem] border-2 border-[#F0E4D3] bg-white p-4 shadow-[0_4px_0_#F0E4D3]",
        className,
      )}
      {...props}
    >
      {children}
    </section>
  );
}

/** Judul bagian dengan emoji dan aksi opsional di kanan. */
export function KidSectionTitle({
  id,
  emoji,
  children,
  action,
  className,
}: {
  id?: string;
  emoji?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-3 flex items-center justify-between gap-3", className)}>
      <h2 id={id} className="flex min-w-0 items-center gap-2 font-kid text-lg font-semibold text-stone-900">
        {emoji ? (
          <span aria-hidden className="text-xl leading-none">
            {emoji}
          </span>
        ) : null}
        <span className="truncate">{children}</span>
      </h2>
      {action}
    </div>
  );
}

/** Kepala halaman: emoji besar di sumur berwarna, judul, dan kalimat ajakan. */
export function KidPageHeader({
  emoji,
  title,
  subtitle,
  tone,
  aside,
}: {
  emoji: string;
  title: string;
  subtitle?: ReactNode;
  tone: KidTone;
  aside?: ReactNode;
}) {
  const t = KID_TONES[tone];
  return (
    <header className="flex items-center gap-3">
      <span
        aria-hidden
        className={cn(
          "flex size-14 shrink-0 items-center justify-center rounded-2xl text-3xl leading-none",
          t.soft,
        )}
      >
        {emoji}
      </span>
      <div className="min-w-0 flex-1">
        <h1 className="font-kid text-2xl font-bold leading-tight text-stone-900">{title}</h1>
        {subtitle ? <p className="text-sm leading-snug text-stone-600">{subtitle}</p> : null}
      </div>
      {aside}
    </header>
  );
}

/** Bilah progres tebal. `value` 0–100. */
export function KidProgressBar({
  value,
  tone,
  label,
  className,
  size = "md",
}: {
  value: number;
  tone: KidTone;
  label: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        "overflow-hidden rounded-full bg-stone-100",
        size === "sm" ? "h-2.5" : size === "lg" ? "h-5" : "h-4",
        className,
      )}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={label}
    >
      <div
        className={cn(
          "relative h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none",
          KID_TONES[tone].fill,
        )}
        style={{ width: `${pct}%` }}
      >
        {/* Kilau atas: membuat bilah terasa seperti tabung berisi. */}
        <span className="absolute inset-x-2 top-[3px] h-[3px] rounded-full bg-white/45" aria-hidden />
      </div>
    </div>
  );
}

/** Cincin progres; isi tengah bebas (emoji atau persen). */
export function KidRing({
  value,
  tone,
  size = 72,
  stroke = 9,
  children,
  label,
}: {
  value: number;
  tone: KidTone;
  size?: number;
  stroke?: number;
  children?: ReactNode;
  label: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}: ${Math.round(pct)}%`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F5EEE4" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={KID_TONES[tone].hex}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

/** Kelas tombol anak: besar, tebal, dengan efek ditekan. */
export function kidButtonClass(
  tone: KidTone | "plain",
  { size = "md", block = false }: { size?: "md" | "lg"; block?: boolean } = {},
) {
  return cn(
    "kid-press inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 font-kid font-semibold disabled:cursor-not-allowed disabled:opacity-50",
    size === "lg" ? "min-h-14 text-lg" : "min-h-12 text-base",
    block && "w-full",
    tone === "plain"
      ? "border-2 border-[#F0E4D3] bg-white text-stone-800 shadow-[0_4px_0_#F0E4D3] hover:bg-stone-50"
      : KID_TONES[tone].button,
  );
}

export function KidLinkButton({
  tone,
  size,
  block,
  className,
  ...props
}: ComponentProps<typeof Link> & { tone: KidTone | "plain"; size?: "md" | "lg"; block?: boolean }) {
  return <Link className={cn(kidButtonClass(tone, { size, block }), className)} {...props} />;
}

/** Keadaan kosong yang tetap mengajak, bukan sekadar "tidak ada data". */
export function KidEmptyState({
  emoji,
  title,
  children,
  action,
  className,
}: {
  emoji: string;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-[1.75rem] border-2 border-dashed border-[#E9DAC4] bg-white/70 px-5 py-7 text-center",
        className,
      )}
    >
      <span aria-hidden className="text-5xl leading-none">
        {emoji}
      </span>
      <p className="mt-3 font-kid text-lg font-semibold text-stone-900">{title}</p>
      {children ? (
        <div className="mx-auto mt-1 max-w-[18rem] text-sm leading-relaxed text-stone-600">{children}</div>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/** Chip kecil berwarna untuk status/label. */
export function KidChip({
  tone,
  children,
  className,
}: {
  tone: KidTone | "stone";
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
        tone === "stone" ? "bg-stone-100 text-stone-700" : cn(KID_TONES[tone].soft, KID_TONES[tone].text),
        className,
      )}
    >
      {children}
    </span>
  );
}
