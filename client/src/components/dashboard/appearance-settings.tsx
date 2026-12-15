"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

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

/** Light / dark / system theme picker. */
export function ThemeSetting() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const themes = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: Monitor },
  ];
  return (
    <SegmentedControl role="radiogroup" aria-labelledby="theme-label">
      {themes.map(({ id, label, icon: Icon }) => {
        const checked = mounted && theme === id;
        return (
          <SegmentedControlItem key={id} role="radio" aria-checked={checked} data-checked={checked ? "" : undefined} onClick={() => setTheme(id)}>
            <Icon aria-hidden="true" /> {label}
          </SegmentedControlItem>
        );
      })}
    </SegmentedControl>
  );
}
