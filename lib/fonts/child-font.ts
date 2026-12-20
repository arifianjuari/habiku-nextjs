import { Fredoka } from "next/font/google";

/**
 * Huruf tampilan mode anak: bulat dan ramah, hanya untuk judul dan angka.
 * Teks isi tetap DM Sans supaya mudah dibaca.
 */
export const childDisplayFont = Fredoka({
  variable: "--font-child",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});
