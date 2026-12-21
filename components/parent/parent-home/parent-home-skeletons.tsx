import { cn } from "@/lib/utils";

function Pulse({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-[#E7E0D2]", className)} />;
}

export function ParentHomeMainSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Memuat ringkasan dan profil anak">
      <Pulse className="h-4 w-48 rounded-lg" />
      <Pulse className="h-16 w-full" />
      <div className="space-y-2">
        <div className="flex min-h-11 items-center justify-between">
          <Pulse className="h-5 w-24 rounded-lg" />
          <Pulse className="h-4 w-20 rounded-lg" />
        </div>
        <Pulse className="h-[148px] w-full" />
        <Pulse className="h-[148px] w-full" />
      </div>
    </div>
  );
}

export function ParentHomeActivitySkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Memuat aktivitas terbaru">
      <Pulse className="h-5 w-40 rounded-lg" />
      <Pulse className="h-[68px] w-full" />
      <Pulse className="h-[68px] w-full" />
      <Pulse className="h-[68px] w-full" />
    </div>
  );
}
