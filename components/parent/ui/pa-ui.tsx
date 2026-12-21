import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Bahasa visual orang tua: formal dan padat.
 * Kanvas abu sangat muda, kartu putih bergaris tipis tanpa bayangan,
 * daftar dikelompokkan dalam satu kartu dengan pemisah, teks 12–15px.
 * Target sentuh tetap 44px. Hanya untuk /parent; mode anak punya kid-ui.
 */

/** Kartu putih datar. */
export function PaCard({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("rounded-xl border border-border bg-card", className)} {...props} />
  );
}

/** Kartu berisi baris-baris dengan garis pemisah. */
export function PaList({ className, ...props }: ComponentProps<"ul">) {
  return (
    <ul
      className={cn(
        "divide-y divide-border overflow-hidden rounded-xl border border-border bg-card",
        className,
      )}
      {...props}
    />
  );
}

/** Judul bagian kecil + jumlah + aksi di kanan. */
export function PaSection({
  id,
  title,
  count,
  action,
  children,
  className,
}: {
  id?: string;
  title: string;
  count?: number;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const headingId = id ?? `pa-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <section aria-labelledby={headingId} className={cn("space-y-2", className)}>
      <div className="flex min-h-8 items-end justify-between gap-2 px-0.5">
        <h2
          id={headingId}
          className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
        >
          {title}
          {typeof count === "number" ? (
            <span className="ml-1.5 tabular-nums text-foreground/70">{count}</span>
          ) : null}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Tautan aksi teks di kanan judul bagian. */
export function PaSectionLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(
        "-my-2 inline-flex min-h-11 items-center text-[13px] font-medium text-primary hover:text-primary/80",
        className,
      )}
      {...props}
    />
  );
}

/** Ringkasan angka berjajar dalam satu kartu. */
export function PaStatGrid({
  items,
  className,
}: {
  items: { label: string; value: ReactNode; href?: string; hint?: string; tone?: "default" | "attention" }[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid divide-x divide-border overflow-hidden rounded-xl border border-border bg-card",
        className,
      )}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item) => {
        const body = (
          <>
            <span className="block text-[11px] font-medium text-muted-foreground">{item.label}</span>
            <span
              className={cn(
                "mt-0.5 block text-lg font-semibold tabular-nums leading-tight",
                item.tone === "attention" ? "text-amber-700" : "text-foreground",
              )}
            >
              {item.value}
            </span>
            {item.hint ? (
              <span className="block truncate text-[11px] text-muted-foreground">{item.hint}</span>
            ) : null}
          </>
        );
        return item.href ? (
          <Link
            key={item.label}
            href={item.href}
            className="min-h-14 px-3 py-2.5 transition-colors hover:bg-muted/60"
          >
            {body}
          </Link>
        ) : (
          <div key={item.label} className="min-h-14 px-3 py-2.5">
            {body}
          </div>
        );
      })}
    </div>
  );
}

export type PaTone = "neutral" | "primary" | "amber" | "red" | "emerald" | "blue";

const CHIP: Record<PaTone, string> = {
  neutral: "bg-muted text-muted-foreground",
  primary: "bg-primary/10 text-primary",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-700",
  emerald: "bg-emerald-100 text-emerald-800",
  blue: "bg-sky-100 text-sky-800",
};

/** Label status kecil. */
export function PaChip({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: PaTone }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium leading-4",
        CHIP[tone],
        className,
      )}
      {...props}
    />
  );
}

/** Keadaan kosong ringkas di dalam kartu. */
export function PaEmpty({
  title,
  children,
  action,
  icon,
  className,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-xl border border-dashed border-border bg-card px-4 py-6 text-center",
        className,
      )}
    >
      {icon ? <div className="mb-2 text-muted-foreground">{icon}</div> : null}
      <p className="text-sm font-semibold text-foreground">{title}</p>
      {children ? (
        <div className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">{children}</div>
      ) : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}


/** Chip filter (pilihan anak, kategori). Tinggi sentuh 40px, aktif = hitam. */
export function PaFilterChip({
  active,
  className,
  ...props
}: ComponentProps<"button"> & { active: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors",
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-card text-muted-foreground hover:bg-muted/60",
        className,
      )}
      {...props}
    />
  );
}

/** Saklar on/off. Trek kecil 36×20, area sentuh 44×44. */
export function PaSwitch({
  checked,
  onCheckedChange,
  className,
  ...props
}: Omit<ComponentProps<"button">, "onClick" | "role"> & {
  checked: boolean;
  onCheckedChange: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onCheckedChange}
      className={cn(
        "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className={cn(
          "inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors duration-200",
          checked ? "justify-end bg-primary" : "justify-start bg-muted-foreground/40",
        )}
      >
        <span className="block size-4 rounded-full bg-white shadow-sm" />
      </span>
    </button>
  );
}
