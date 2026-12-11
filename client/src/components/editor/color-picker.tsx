import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * The browser's color input, restyled as a plain rounded swatch: no inner padding or frame.
 * Clicking it still opens the system color dialog.
 */
export function ColorInput({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
  return <input type="color" {...props} className={cn(
    "size-8 shrink-0 cursor-pointer appearance-none rounded-lg border-0 bg-transparent p-0 ring-1 ring-foreground/15 outline-none transition-[box-shadow,scale]",
    "hover:ring-foreground/30 active:scale-95 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
    "[&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-lg [&::-webkit-color-swatch]:border-0",
    "[&::-moz-color-swatch]:rounded-lg [&::-moz-color-swatch]:border-0",
    className,
  )} />;
}
