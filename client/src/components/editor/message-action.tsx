import { Tooltip } from "@base-ui/react/tooltip";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function MessageAction({ label, tooltip = label, disabled, onClick, className, ...props }: ComponentProps<typeof Button> & { label: string; tooltip?: string }) {
  // Disabled actions stay focusable (aria-disabled, click ignored) so their tooltip still explains why.
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={<Button type="button" variant="ghost" size="icon-sm" aria-label={label} {...props}
        aria-disabled={disabled || undefined} onClick={disabled ? undefined : onClick}
        className={cn(disabled && "cursor-not-allowed opacity-64", className)} />} />
      <Tooltip.Portal>
        <Tooltip.Positioner sideOffset={6} className="z-50">
          <Tooltip.Popup className="max-w-56 rounded-md bg-popover px-2 py-1 text-xs text-popover-foreground shadow-md ring-1 ring-border">
            {tooltip}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
