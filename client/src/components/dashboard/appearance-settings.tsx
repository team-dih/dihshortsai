"use client";

import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { setPalette, usePalette, type Palette } from "@/lib/palette";
import { cn } from "@/lib/utils";

const options: { id: Palette; label: string; swatch: string[] }[] = [
  { id: "neutral", label: "Neutral", swatch: ["#17171a", "#62626b", "#0071e3"] },
  { id: "grayscale", label: "Grayscale", swatch: ["#141414", "#595959", "#d2d2d2"] },
];

/** Colour scheme picker. Applies at once and is remembered in this browser. */
export function ColorSchemeSetting() {
  const palette = usePalette();
  return (
    <SegmentedControl role="radiogroup" aria-labelledby="color-scheme-label">
      {options.map((option) => (
        <SegmentedControlItem
          key={option.id}
          role="radio"
          aria-checked={palette === option.id}
          data-checked={palette === option.id ? "" : undefined}
          onClick={() => setPalette(option.id)}
        >
          <span aria-hidden="true" className="flex -space-x-1">
            {option.swatch.map((color, i) => (
              <span key={i} className={cn("size-3 rounded-full ring-2 ring-background")} style={{ background: color }} />
            ))}
          </span>
          {option.label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
