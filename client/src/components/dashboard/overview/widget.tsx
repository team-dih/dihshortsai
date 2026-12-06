"use client";

import { animate, motion, useInView, useReducedMotion, type HTMLMotionProps } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const MotionCard = motion.create(Card);

/** iOS-style ease used across the overview. */
export const springy = { type: "spring", stiffness: 380, damping: 30 } as const;
export const easeOut = [0.22, 1, 0.36, 1] as const;

/**
 * A home-screen style widget: a shadcn Card on the `widget` surface that rises and
 * un-blurs into view, and lifts on hover when `interactive`.
 */
export function Widget({
  className,
  delay = 0,
  interactive = false,
  children,
  ...props
}: Omit<HTMLMotionProps<"div">, "children"> & { delay?: number; interactive?: boolean; children?: ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <MotionCard
      className={cn("widget relative gap-0 rounded-[1.75rem] py-0", className)}
      initial={reduce ? false : { opacity: 0, y: 24, scale: 0.98, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.7, delay, ease: easeOut }}
      whileHover={interactive && !reduce ? { y: -4, transition: springy } : undefined}
      whileTap={interactive && !reduce ? { scale: 0.985, transition: springy } : undefined}
      {...props}
    >
      {children}
    </MotionCard>
  );
}

/** Small uppercase label with an icon tile, used at the top of widgets and sections. */
export function Eyebrow({ icon: Icon, children, className }: { icon?: React.ElementType; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.12em] text-muted-foreground uppercase", className)}>
      {Icon && (
        <span className="grid size-5 place-items-center rounded-md bg-primary/10 text-primary">
          <Icon className="size-3" strokeWidth={2.2} aria-hidden="true" />
        </span>
      )}
      {children}
    </span>
  );
}

export function SectionHeader({ eyebrow, icon, title, description, action }: {
  eyebrow: string;
  icon?: React.ElementType;
  title: ReactNode;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-xl space-y-2.5">
        <Eyebrow icon={icon}>{eyebrow}</Eyebrow>
        <h2 className="text-2xl font-semibold tracking-[-0.03em] text-balance sm:text-[1.75rem]">{title}</h2>
        {description && <p className="text-[15px] leading-relaxed text-pretty text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** A number that counts up from 0 the first time it is seen. */
export function CountUp({ value, format = (n) => Math.round(n).toLocaleString() }: { value: number; format?: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!node || !inView) return;
    if (reduce) {
      node.textContent = format(value);
      return;
    }
    const controls = animate(0, value, { duration: 1.2, ease: easeOut, onUpdate: (n) => { node.textContent = format(n); } });
    return () => controls.stop();
  }, [format, inView, reduce, value]);

  return <span ref={ref} className="tabular-nums">{format(0)}</span>;
}

/** Deterministic waveform bars that breathe while `active`. */
export function Waveform({ bars = 28, active = true, className, barClassName }: {
  bars?: number;
  active?: boolean;
  className?: string;
  barClassName?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden="true" className={cn("flex h-12 items-center gap-[3px]", className)}>
      {Array.from({ length: bars }, (_, i) => {
        const base = 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45));
        return (
          <motion.span
            key={i}
            className={cn("h-full w-[3px] origin-center rounded-full bg-current", barClassName)}
            initial={{ scaleY: base }}
            animate={active && !reduce ? { scaleY: [base, Math.min(1, base + 0.45), base * 0.5, base] } : { scaleY: base }}
            transition={{ duration: 1.1 + (i % 5) * 0.15, repeat: Infinity, ease: "easeInOut", delay: (i % 7) * 0.08 }}
          />
        );
      })}
    </div>
  );
}
