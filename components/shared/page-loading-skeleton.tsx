import { cn } from "@/lib/utils";

type PageLoadingSkeletonProps = {
  variant?: "parent" | "child";
  className?: string;
};

export function PageLoadingSkeleton({
  variant = "parent",
  className,
}: PageLoadingSkeletonProps) {
  const isChild = variant === "child";

  return (
    <div className={cn("animate-pulse space-y-4", className)} aria-busy="true" aria-label="Memuat halaman">
      <div className={cn("h-28 rounded-3xl", isChild ? "rounded-[1.75rem] bg-[#F3E7D6]" : "h-16 rounded-2xl bg-[#E7E0D2]")} />
      <div className="grid gap-3">
        <div className={cn("h-24 rounded-3xl", isChild ? "rounded-[1.75rem] bg-white" : "rounded-2xl border border-[#D9D0BF] bg-[#FBF9F4]")} />
        <div className={cn("h-24 rounded-3xl", isChild ? "rounded-[1.75rem] bg-white" : "rounded-2xl border border-[#D9D0BF] bg-[#FBF9F4]")} />
        <div className={cn("h-20 rounded-3xl", isChild ? "rounded-[1.75rem] bg-[#F3E7D6]/70" : "rounded-2xl border border-[#D9D0BF] bg-[#FBF9F4]")} />
      </div>
    </div>
  );
}
