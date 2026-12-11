"use client";

import Link from "next/link";
import { useId, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

type SlidingSelectorProps<T extends string> = {
  options: readonly { label: T; href?: string; prefetch?: boolean; content?: ReactNode }[];
  value: T;
  onSelect: (label: T) => void;
  label: string;
  variant: "navbar" | "mobile" | "currency" | "plan";
  radioName?: string;
};

const styles = {
  plan: {
    group: "grid grid-cols-3 gap-1 rounded-2xl border border-foreground/15 bg-background/70 p-1",
    item: "grid min-h-14 min-w-0 cursor-pointer place-items-center rounded-xl px-1.5 py-2 text-center text-foreground/80 hover:bg-foreground/5 hover:text-foreground has-checked:text-background has-checked:hover:text-background has-focus-visible:z-20 has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-ring sm:px-2",
    indicator: "bg-foreground shadow-sm",
  },
  navbar: {
    group: "hidden h-11 items-center gap-1 md:flex",
    item: "rounded-full px-4 py-2 text-foreground/65 hover:text-foreground aria-[current=location]:font-medium aria-[current=location]:text-foreground",
    indicator: "bg-accent shadow-(--glass-shadow)",
  },
  mobile: {
    group: "flex flex-col gap-1",
    item: "rounded-2xl px-4 py-3 text-foreground/75 hover:text-foreground aria-[current=location]:font-medium aria-[current=location]:text-foreground",
    indicator: "bg-accent",
  },
  currency: {
    group:
      "inline-grid shrink-0 grid-cols-2 rounded-full bg-foreground/[0.06] p-[3px] ring-1 ring-inset ring-foreground/[0.08]",
    item: "min-h-8 min-w-12 cursor-pointer rounded-full px-2.5 font-medium tracking-wide text-muted-foreground hover:text-foreground aria-pressed:text-blue-800 dark:aria-pressed:text-blue-200",
    indicator:
      "bg-background shadow-[0_1px_3px_rgb(0_0_0/0.15)] ring-1 ring-inset ring-foreground/10 dark:bg-accent",
  },
};

export function SlidingSelector<T extends string>({
  options,
  value,
  onSelect,
  label,
  variant,
  radioName,
}: SlidingSelectorProps<T>) {
  const indicatorId = useId();
  const reduceMotion = useReducedMotion();
  const style = styles[variant];
  const itemClass = `relative text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring ${style.item}`;

  return (
    <div role="group" aria-label={label} className={style.group}>
      {options.map(({ label: option, href, prefetch, content: optionContent }) => {
        const selected = option === value;
        const content = (
          <>
            {selected && (
              <motion.span
                aria-hidden="true"
                layoutId={indicatorId}
                className={`pointer-events-none absolute inset-0 rounded-[inherit] ${style.indicator}`}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 420, damping: 32 }
                }
              />
            )}
            <span className="relative z-10">{optionContent ?? option}</span>
          </>
        );
        if (radioName) {
          return (
            <label key={option} className={itemClass}>
              <input
                type="radio"
                name={radioName}
                aria-label={option}
                value={option}
                checked={selected}
                onChange={() => onSelect(option)}
                className="sr-only"
              />
              {content}
            </label>
          );
        }
        return href ? (
          <Link
            key={option}
            href={href}
            prefetch={prefetch}
            aria-current={selected ? "location" : undefined}
            className={itemClass}
            onClick={() => onSelect(option)}
          >
            {content}
          </Link>
        ) : (
          <button
            key={option}
            type="button"
            aria-pressed={selected}
            className={itemClass}
            onClick={(event) => {
              event.stopPropagation();
              onSelect(option);
            }}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}
