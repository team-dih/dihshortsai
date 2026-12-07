"use client";

import { RotateCw } from "lucide-react";
import { useAnimate, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";

import { easeOut } from "./widget";

const SEEN_KEY = "cliploom:walkthrough:refresh";

/**
 * Glass refresh button for the hero rail. Static for now: a click only spins the icon.
 * First visit on desktop shows a one-time walkthrough pointing at it.
 */
export function RefreshButton() {
  const reduce = useReducedMotion();
  const [icon, animate] = useAnimate<HTMLSpanElement>();
  const [tour, setTour] = useState(false);

  useEffect(() => {
    // The rail only renders on lg screens, so only point at it there.
    if (localStorage.getItem(SEEN_KEY) || !window.matchMedia("(min-width: 64rem)").matches) return;
    const timer = setTimeout(() => setTour(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  const dismiss = () => {
    setTour(false);
    localStorage.setItem(SEEN_KEY, "1");
  };

  const spin = () => {
    if (reduce || !icon.current) return;
    // Overshoot to 390° and settle back on 360° for a springy "refreshing" turn.
    animate(icon.current, { rotate: [0, 390, 360] }, { duration: 0.8, times: [0, 0.7, 1], ease: easeOut });
  };

  return (
    <Popover open={tour} onOpenChange={(open) => !open && dismiss()}>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            aria-label="Refresh"
            onClick={spin}
            className="glass size-10 rounded-full text-muted-foreground hover:bg-transparent hover:text-foreground dark:hover:bg-transparent"
          />
        }
      >
        <span ref={icon} className="grid place-items-center">
          <RotateCw className="size-4" aria-hidden="true" />
        </span>
      </PopoverTrigger>
      <PopoverContent
        side="right"
        sideOffset={14}
        initialFocus={false}
        finalFocus={false}
        className="relative w-60 overflow-visible rounded-2xl p-3.5"
      >
        <span aria-hidden="true" className="absolute top-1/2 -left-1.5 size-3 -translate-y-1/2 rotate-45 rounded-[3px] bg-popover" />
        <PopoverHeader>
          <PopoverTitle>Refresh for the latest</PopoverTitle>
          <PopoverDescription>
            Updates don&apos;t stream in live yet. Tap here to refresh and see your newest changes.
          </PopoverDescription>
        </PopoverHeader>
        <Button size="sm" onClick={dismiss} className="self-end rounded-full px-3">
          Got it
        </Button>
      </PopoverContent>
    </Popover>
  );
}
