/** Shared by the server root layout and the client palette store (lib/palette.ts). */

export const PALETTE_KEY = "app-palette";

/**
 * Runs in <head> before the page paints (app/layout.tsx), so a saved scheme never
 * flashes the default first. Neutral is the absence of the attribute.
 */
export const paletteScript = `try{if(localStorage.getItem(${JSON.stringify(PALETTE_KEY)})==="grayscale")document.documentElement.dataset.palette="grayscale"}catch(e){}`;
