"use client";

import type React from "react";
import { Popover, PopoverDescription, PopoverPopup, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";

/**
 * The editor's settings popovers. PopoverPopup already pads and scrolls its content (in its
 * viewport), so spacing lives in the body stack here, never on the popup itself.
 */
export function SettingsPopover({ trigger, title, description, align = "start", children }: {
  /** A SettingsPopoverTrigger with its button, label and icon. */
  trigger: React.ReactElement;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "start" | "center" | "end";
  children: React.ReactNode;
}) {
  return <Popover>
    {trigger}
    <PopoverPopup align={align} className="w-80">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <PopoverTitle className="text-base">{title}</PopoverTitle>
          {description && <PopoverDescription className="text-xs">{description}</PopoverDescription>}
        </div>
        {children}
      </div>
    </PopoverPopup>
  </Popover>;
}

/** A titled group inside a settings popover, divided from the one above. */
export function SettingsPopoverSection({ title, description, children }: {
  title: React.ReactNode; description?: React.ReactNode; children: React.ReactNode;
}) {
  return <section className="flex flex-col gap-4 border-t pt-4">
    <div className="flex flex-col gap-1">
      <h3 className="text-sm font-medium">{title}</h3>
      {description && <p className="text-xs text-muted-foreground">{description}</p>}
    </div>
    {children}
  </section>;
}

export { PopoverTrigger as SettingsPopoverTrigger };
