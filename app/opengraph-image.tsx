import { ImageResponse } from "next/og";
import { HabikuMark } from "@/components/shared/habiku-mark";

export const alt = "Habiku: misi harian anak, disetujui orang tua";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f4fbf7",
          padding: "72px 80px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 88,
              height: 88,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 24,
              background: "linear-gradient(165deg, #10b981 0%, #047857 100%)",
              color: "white",
            }}
          >
            <HabikuMark size={56} />
          </div>
          <div
            style={{
              fontSize: 48,
              fontWeight: 700,
              color: "#14532d",
              letterSpacing: -1,
            }}
          >
            Habiku
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              color: "#14532d",
              lineHeight: 1.1,
              letterSpacing: -1.5,
            }}
          >
            Misi harian anak, disetujui orang tua
          </div>
          <div style={{ fontSize: 28, color: "#3f6b56", lineHeight: 1.35 }}>
            Atur tugas, terima bukti, lalu arahkan energi ke target hadiah.
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
