"use client";

import { useRef, type ReactNode } from "react";
import { instrumentSerif } from "@/fonts/instrument-serif";
import { VariableFontCursorProximity } from "./variable-font-cursor-proximity";

export function FooterWordmark({ children }: { children?: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={containerRef}
      className={`${instrumentSerif.variable} section-container pb-0! mt-32 flex items-center justify-center flex-col print:hidden`}
    >
      {children}
      <VariableFontCursorProximity
        className="z-1 select-none whitespace-nowrap bg-linear-to-b from-background from-30% bg-clip-text leading-tight! tracking-[-0.025em] text-transparent text-[min(8rem,30vw)] sm:text-[min(16rem,30vw)] md:text-[min(18rem,30vw)] lg:text-[min(25rem,30vw)] font-(family-name:--font-instrument-serif) to-foreground/20 to-100%"
        containerRef={containerRef}
        fromFontVariationSettings="'wght' 400"
        toFontVariationSettings="'wght' 900"
        radius={500}
      >
        Cliploom
      </VariableFontCursorProximity>
    </div>
  );
}
