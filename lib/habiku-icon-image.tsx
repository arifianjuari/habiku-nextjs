import { HabikuMark } from "@/components/shared/habiku-mark";

type HabikuIconImageProps = {
  size: number;
  maskable?: boolean;
};

export function HabikuIconImage({ size, maskable = false }: HabikuIconImageProps) {
  const markSize = Math.round(size * (maskable ? 0.46 : 0.62));
  const borderRadius = maskable ? 0 : Math.round(size * 0.22);

  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(165deg, #10b981 0%, #047857 100%)",
        borderRadius,
        color: "white",
      }}
    >
      <HabikuMark size={markSize} />
    </div>
  );
}
