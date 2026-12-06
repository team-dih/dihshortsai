import type { CSSProperties } from "react";

/** The blue palette the site's RainbowButtons use. */
export const brandRainbow = {
  "--color-1": "#3f6fa9",
  "--color-2": "#5b82b6",
  "--color-3": "#4785ff",
  "--color-4": "#7899c0",
  "--color-5": "#a8bdd8",
  "--speed": "6s",
} as CSSProperties;

/** Inverted (foreground-filled) RainbowButton for the main call to action, as on the original pricing cards. */
export const primaryRainbow = {
  style: { ...brandRainbow, color: "var(--background)" } as CSSProperties,
  className:
    "[--rainbow-button-surface:var(--foreground)] dark:[--rainbow-button-surface:color-mix(in_srgb,var(--foreground)_90%,transparent)]",
};
