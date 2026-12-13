"use client";

import { useSyncExternalStore } from "react";

import { PALETTE_KEY } from "@/lib/palette-script";

/** App colour schemes; see the "App colour schemes" block in app/globals.css. */
export type Palette = "neutral" | "grayscale";

export const defaultPalette: Palette = "grayscale";

const CHANGE = "app-palette-change";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function read(): Palette {
  return document.documentElement.dataset.palette === "neutral" ? "neutral" : defaultPalette;
}

export function setPalette(palette: Palette) {
  const root = document.documentElement;
  if (palette !== defaultPalette) root.dataset.palette = palette;
  else delete root.dataset.palette;
  try {
    if (palette === defaultPalette) localStorage.removeItem(PALETTE_KEY);
    else localStorage.setItem(PALETTE_KEY, palette);
  } catch {}
  window.dispatchEvent(new Event(CHANGE));
}

/** The active scheme; another tab changing it updates this one too. */
export function usePalette(): Palette {
  return useSyncExternalStore(subscribe, read, () => defaultPalette);
}
