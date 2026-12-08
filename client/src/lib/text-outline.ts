/**
 * Text outline as a ring of hard-edged text shadows. -webkit-text-stroke is avoided on
 * purpose: the MP4 renderer strokes glyphs with canvas miter joins (spikes on M/A/V/W),
 * while shadows are plain glyph fills that the preview and the export paint identically.
 * `width` is the visible outline thickness outside the glyph.
 */
export function textOutline(width: number, color: string) {
  if (width <= 0) return "none";
  const steps = Math.min(48, Math.max(12, Math.ceil((2 * Math.PI * width) / 1.5)));
  return Array.from({ length: steps }, (_, step) => {
    const angle = (step / steps) * 2 * Math.PI;
    return `${(Math.cos(angle) * width).toFixed(2)}px ${(Math.sin(angle) * width).toFixed(2)}px 0 ${color}`;
  }).join(", ");
}
