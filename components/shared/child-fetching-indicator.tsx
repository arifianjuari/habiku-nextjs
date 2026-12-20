import { cn } from "@/lib/utils";

export function ChildFetchingIndicator({
  isFetching,
  className,
}: {
  isFetching: boolean;
  className?: string;
}) {
  if (!isFetching) return null;

  return (
    <div
      className={cn(
        "pointer-events-none fixed left-1/2 top-2 z-50 -translate-x-1/2 rounded-full bg-stone-900/85 px-3 py-1 text-xs font-semibold text-white",
        className,
      )}
      aria-live="polite"
    >
      Memperbarui…
    </div>
  );
}
