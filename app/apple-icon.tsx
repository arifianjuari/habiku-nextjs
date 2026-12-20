import { ImageResponse } from "next/og";
import { HabikuIconImage } from "@/lib/habiku-icon-image";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<HabikuIconImage size={180} maskable />, {
    ...size,
  });
}
