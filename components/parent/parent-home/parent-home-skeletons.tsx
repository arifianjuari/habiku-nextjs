import { cn } from "@/lib/utils";

function Pulse({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-muted", className)} />;
}

export function ParentHomeMainSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Memuat ringkasan dan profil anak">
      <div className="space-y-3">
        <Pulse className="h-[72px] w-full rounded-2xl shadow-[0_8px_18px_-6px_rgba(15,23,20,0.14)]" />
        <Pulse className="h-[5.5rem] w-full rounded-2xl shadow-[0_8px_18px_-6px_rgba(15,23,20,0.14)]" />
      </div>
      <div className="space-y-2">
        <div className="flex min-h-11 items-center justify-between">
          <Pulse className="h-5 w-32" />
          <Pulse className="h-4 w-20" />
        </div>
        <div className="flex gap-2 overflow-hidden">
          <Pulse className="h-[144px] min-w-[80%] shrink-0 rounded-2xl shadow-[0_8px_18px_-6px_rgba(15,23,20,0.14)]" />
          <Pulse className="h-[144px] min-w-[80%] shrink-0 rounded-2xl shadow-[0_8px_18px_-6px_rgba(15,23,20,0.14)]" />
        </div>
      </div>
    </div>
  );
}

export function ParentHomeActivitySkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Memuat aktivitas terbaru">
      <Pulse className="h-5 w-40" />
      <Pulse className="h-[68px] w-full rounded-2xl" />
      <Pulse className="h-[68px] w-full rounded-2xl" />
      <Pulse className="h-[68px] w-full rounded-2xl" />
    </div>
  );
}
