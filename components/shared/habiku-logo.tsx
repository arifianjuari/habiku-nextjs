import { HabikuMark } from "@/components/shared/habiku-mark";
import { cn } from "@/lib/utils";

type HabikuLogoProps = {
  className?: string;
  showWordmark?: boolean;
};

export function HabikuLogo({ className, showWordmark = true }: HabikuLogoProps) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span className="flex size-10 items-center justify-center rounded-[0.9rem] bg-[linear-gradient(165deg,#10b981_0%,#047857_100%)] text-white shadow-[0_8px_18px_-10px_rgba(4,120,87,0.85)]">
        <HabikuMark size={26} />
      </span>
      {showWordmark ? (
        <span className="font-heading text-[1.35rem] font-semibold tracking-tight text-foreground">
          Habiku
        </span>
      ) : (
        <span className="sr-only">Habiku</span>
      )}
    </div>
  );
}
