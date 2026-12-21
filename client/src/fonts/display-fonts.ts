import { Anton, Archivo_Black, Bangers, Bebas_Neue, Luckiest_Guy, Montserrat } from "next/font/google";

import type { TopListFont } from "@/lib/top-list";

/**
 * Heavy display faces used by viral ranking videos. next/font serves them from this site, so the
 * preview and the MP4 export draw the same letters. loadDisplayFont requests the chosen
 * font without preloading every alternative on unrelated editors and route prefetches.
 */
const anton = Anton({ weight: "400", subsets: ["latin"], preload: false, display: "block" });
const bangers = Bangers({ weight: "400", subsets: ["latin"], preload: false, display: "block" });
const bebas = Bebas_Neue({ weight: "400", subsets: ["latin"], preload: false, display: "block" });
const luckiest = Luckiest_Guy({ weight: "400", subsets: ["latin"], preload: false, display: "block" });
const archivo = Archivo_Black({ weight: "400", subsets: ["latin"], preload: false, display: "block" });
const montserrat = Montserrat({ weight: ["800", "900"], subsets: ["latin"], preload: false, display: "block" });

const emoji = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"';

/** CSS font-family and weight for each choice. Emoji fonts follow so medals and the crown render. */
export const displayFonts: Record<TopListFont, { family: string; weight: number }> = {
  Anton: { family: `${anton.style.fontFamily}, Impact, sans-serif, ${emoji}`, weight: 400 },
  Bangers: { family: `${bangers.style.fontFamily}, Impact, sans-serif, ${emoji}`, weight: 400 },
  "Bebas Neue": { family: `${bebas.style.fontFamily}, Impact, sans-serif, ${emoji}`, weight: 400 },
  "Luckiest Guy": { family: `${luckiest.style.fontFamily}, Impact, sans-serif, ${emoji}`, weight: 400 },
  "Archivo Black": { family: `${archivo.style.fontFamily}, "Arial Black", sans-serif, ${emoji}`, weight: 400 },
  Montserrat: { family: `${montserrat.style.fontFamily}, Arial, sans-serif, ${emoji}`, weight: 900 },
  Impact: { family: `Impact, "Arial Black", sans-serif, ${emoji}`, weight: 400 },
  "Arial Black": { family: `"Arial Black", "Arial Bold", Arial, sans-serif, ${emoji}`, weight: 900 },
};

/** Waits until a font can be drawn, so line wrapping and the export use the real letters. */
export async function loadDisplayFont(font: TopListFont) {
  const { family, weight } = displayFonts[font];
  if (typeof document === "undefined" || !document.fonts) return;
  await document.fonts.load(`${weight} 80px ${family}`, "TOP 5 #1 ranked").catch(() => {});
}
