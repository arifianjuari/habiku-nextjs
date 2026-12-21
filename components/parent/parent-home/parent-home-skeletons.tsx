import { cn } from "@/lib/utils";

function Pulse({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-white", className)} />;
}

export function ParentHomeMainSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Memuat ringkasan dan profil anak">
      <div className="space-y-3">
        <Pulse className="h-14 w-full" />
        <Pulse className="h-16 w-full" />
      </div>
      <div className="space-y-2">
        <div className="flex min-h-11 items-center justify-between">
          <Pulse className="h-5 w-32" />
          <Pulse className="h-4 w-20" />
        </div>
        <Pulse className="h-[176px] w-full" />
        <Pulse className="h-[176px] w-full" />
      </div>
    </div>
  );
}

export function ParentHomeActivitySkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Memuat aktivitas terbaru">
      <Pulse className="h-5 w-40" />
      <Pulse className="h-[68px] w-full" />
      <Pulse className="h-[68px] w-full" />
      <Pulse className="h-[68px] w-full" />
    </div>
  );
}
