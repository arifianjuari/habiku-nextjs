import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PaCard({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-2xl border border-[#D9D0BF] bg-[#FBF9F4]", className)}
      {...props}
    />
  );
}

export function PaList({ className, ...props }: ComponentProps<"ul">) {
  return (
    <ul
      className={cn(
        "divide-y divide-[#D9D0BF] overflow-hidden rounded-2xl border border-[#D9D0BF] bg-[#FBF9F4]",
        className,
      )}
      {...props}
    />
  );
}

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
    <section aria-labelledby={headingId} className={cn("space-y-2.5", className)}>
      <div className="flex min-h-8 items-end justify-between gap-2 px-0.5">
        <h2
          id={headingId}
          className="text-[16px] font-bold leading-tight text-[#323330]"
        >
          {title}
          {typeof count === "number" ? (
            <span className="ml-1.5 text-[12.5px] font-semibold tabular-nums text-[#6E6A60]">{count}</span>
          ) : null}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function PaSectionLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn(
        "-my-2 inline-flex min-h-11 items-center text-[12.5px] font-semibold text-[#4F6844] hover:text-[#323330]",
        className,
      )}
      {...props}
    />
  );
}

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
        "grid divide-x divide-[#D9D0BF] overflow-hidden rounded-2xl border border-[#D9D0BF] bg-[#FBF9F4]",
        className,
      )}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item) => {
        const body = (
          <>
            <span className="block text-[11px] font-semibold text-[#6E6A60]">{item.label}</span>
            <span
              className={cn(
                "mt-0.5 block text-[18px] font-bold tabular-nums leading-tight",
                item.tone === "attention" ? "text-[#8E4B3A]" : "text-[#323330]",
              )}
            >
              {item.value}
            </span>
            {item.hint ? (
              <span className="block truncate text-[11px] text-[#6E6A60]">{item.hint}</span>
            ) : null}
          </>
        );
        return item.href ? (
          <Link
            key={item.label}
            href={item.href}
            className="min-h-14 px-3 py-2.5 hover:bg-[#E7E0D2]"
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
  neutral: "bg-[#E7E0D2] text-[#323330]",
  primary: "bg-[#E3E8DC] text-[#323330]",
  amber: "bg-[#F3E2DA] text-[#8E4B3A]",
  red: "bg-[#F3E2DA] text-[#8E4B3A]",
  emerald: "bg-[#E3E8DC] text-[#323330]",
  blue: "bg-[#E7E0D2] text-[#323330]",
};

export function PaChip({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: PaTone }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold leading-4",
        CHIP[tone],
        className,
      )}
      {...props}
    />
  );
}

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
        "flex flex-col items-center rounded-2xl border border-dashed border-[#D9D0BF] bg-[#FBF9F4] px-4 py-6 text-center",
        className,
      )}
    >
      {icon ? <div className="mb-2 text-[#6E6A60]">{icon}</div> : null}
      <p className="text-[14.5px] font-bold text-[#323330]">{title}</p>
      {children ? (
        <div className="mt-1 max-w-xs text-[12.5px] leading-relaxed text-[#6E6A60]">{children}</div>
      ) : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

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
        "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition-colors",
        active
          ? "bg-[#323330] text-[#F1EDE4]"
          : "border border-[#C6B29A] bg-transparent text-[#323330] hover:bg-[#E7E0D2]",
        className,
      )}
      {...props}
    />
  );
}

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
        "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#323330] disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className={cn(
          "inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors duration-200",
          checked ? "justify-end bg-[#4F6844]" : "justify-start bg-[#C6B29A]",
        )}
      >
        <span className="block size-4 rounded-full bg-[#FBF9F4]" />
      </span>
    </button>
  );
}
