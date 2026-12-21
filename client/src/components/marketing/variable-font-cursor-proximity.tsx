"use client";

import { useReducedMotion } from "motion/react";
import React, { type ElementType, forwardRef, useEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";

export type VariableFontCursorProximityProps = {
  children: React.ReactNode;
  as?: ElementType;
  fromFontVariationSettings: string;
  toFontVariationSettings: string;
  containerRef: React.RefObject<HTMLDivElement | null>;
  radius?: number;
  falloff?: "linear" | "exponential" | "gaussian";
  className?: string;
} & React.HTMLAttributes<HTMLElement>;

export const VariableFontCursorProximity = forwardRef<
  HTMLElement,
  VariableFontCursorProximityProps
>(
  (
    {
      children,
      as = "span",
      fromFontVariationSettings,
      toFontVariationSettings,
      containerRef,
      radius = 50,
      falloff = "linear",
      className,
      ...props
    },
    ref,
  ) => {
    const reduceMotion = useReducedMotion();
    const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);

    const parsedSettings = useMemo(() => {
      const parse = (s: string) =>
        new Map(
          s.split(",").map((p) => {
            const parts = p.trim().split(" ");
            const name = parts[0] ?? "";
            const value = parts[1] ?? "0";
            return [name.replace(/['"]/g, ""), Number.parseFloat(value)];
          }),
        );

      const from = parse(fromFontVariationSettings);
      const to = parse(toFontVariationSettings);

      return Array.from(from.entries()).map(([axis, fromVal]) => ({
        axis,
        fromValue: fromVal,
        toValue: to.get(axis) ?? fromVal,
      }));
    }, [fromFontVariationSettings, toFontVariationSettings]);

    // Update only when the pointer moves while the container is on screen (at most once a
    // frame), instead of measuring every letter on every frame of every page.
    useEffect(() => {
      const container = containerRef.current;
      if (!container || reduceMotion) return;

      const calcFalloff = (distance: number): number => {
        const norm = Math.min(Math.max(1 - distance / radius, 0), 1);
        if (falloff === "exponential") return norm ** 2;
        if (falloff === "gaussian") return Math.exp(-((distance / (radius / 2)) ** 2) / 2);
        return norm;
      };

      let visible = false;
      let frame = 0;
      const pointer = { x: 0, y: 0 };

      const update = () => {
        frame = 0;
        // Read all positions before font weight changes invalidate layout.
        const positions = letterRefs.current.map((letter) => letter?.getBoundingClientRect());
        letterRefs.current.forEach((letter, index) => {
          const rect = positions[index];
          if (!letter || !rect) return;
          const distance = Math.hypot(pointer.x - (rect.left + rect.width / 2), pointer.y - (rect.top + rect.height / 2));
          if (distance >= radius) {
            if (letter.style.fontVariationSettings !== fromFontVariationSettings) {
              letter.style.fontVariationSettings = fromFontVariationSettings;
            }
            return;
          }
          const amount = calcFalloff(distance);
          letter.style.fontVariationSettings = parsedSettings
            .map(({ axis, fromValue, toValue }) => `'${axis}' ${fromValue + (toValue - fromValue) * amount}`)
            .join(", ");
        });
      };

      const onPointerMove = (event: PointerEvent) => {
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        if (visible && !frame) frame = requestAnimationFrame(update);
      };

      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
      });
      observer.observe(container);
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      return () => {
        observer.disconnect();
        window.removeEventListener("pointermove", onPointerMove);
        cancelAnimationFrame(frame);
      };
    }, [containerRef, reduceMotion, radius, falloff, parsedSettings, fromFontVariationSettings]);

    const words = String(children).split(" ");
    let letterIndex = 0;
    const ElementTag = as;

    return (
      <ElementTag
        className={cn(className)}
        data-text={children}
        ref={ref}
        {...props}
      >
        {words.map((word, wordIndex) => (
          <span
            aria-hidden
            className="inline-block whitespace-nowrap"
            key={wordIndex}
          >
            {word.split("").map((letter) => {
              const idx = letterIndex++;
              return (
                <span
                  aria-hidden="true"
                  className="inline-block"
                  key={idx}
                  ref={(el: HTMLSpanElement | null) => {
                    letterRefs.current[idx] = el;
                  }}
                >
                  {letter}
                </span>
              );
            })}
            {wordIndex < words.length - 1 && (
              <span className="inline-block">&nbsp;</span>
            )}
          </span>
        ))}
        <span className="sr-only">{children}</span>
      </ElementTag>
    );
  },
);

VariableFontCursorProximity.displayName = "VariableFontCursorProximity";
