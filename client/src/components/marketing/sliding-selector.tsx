"use client";

import Link from "next/link";
import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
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
    group: "relative isolate grid grid-cols-2 gap-1 rounded-full bg-muted p-1",
    item: "grid min-h-12 min-w-0 cursor-pointer place-items-center rounded-full px-1.5 py-2 text-center font-medium text-foreground has-focus-visible:z-20 has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-ring sm:px-2",
    indicator: "grain-button",
  },
  navbar: {
    group: "relative hidden h-11 shrink-0 items-center gap-1 md:flex",
    item: "rounded-full px-4 py-2 font-medium text-foreground/65 hover:text-foreground aria-[current=location]:text-foreground",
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

function NavbarIndicator({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const indicator = ref.current;
    const group = indicator?.parentElement;
    const link = group?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!indicator || !group || !link) return;

    // Local offsets stay stable while the fixed navbar resizes or the page scrolls.
    const position = () => {
      indicator.style.transform = `translateX(${link.offsetLeft}px)`;
      indicator.style.width = `${link.offsetWidth}px`;
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(group);
    observer.observe(link);
    return () => observer.disconnect();
  }, [value]);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-y-1 left-0 rounded-full motion-safe:transition-[transform,width] motion-safe:duration-200 motion-safe:ease-out ${styles.navbar.indicator}`}
    />
  );
}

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
  const selectedIndex = options.findIndex(({ label: option }) => option === value);

  return (
    <div role="group" aria-label={label} className={style.group}>
      {variant === "navbar" && value && <NavbarIndicator value={value} />}
      {variant === "plan" && selectedIndex >= 0 && (
        <span
          aria-hidden="true"
          className="grain-button pointer-events-none absolute inset-y-1 left-1 w-[calc((100%-0.75rem)/2)] rounded-full motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out"
          style={{ transform: `translateX(calc(${selectedIndex} * (100% + 0.25rem)))` }}
        />
      )}
      {options.map(({ label: option, href, prefetch, content: optionContent }) => {
        const selected = option === value;
        const billingLabel = variant === "plan" && selected ? "text-background" : "";
        const content = (
          <>
            {selected && variant !== "navbar" && variant !== "plan" && (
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
            <span className={`relative z-10 ${billingLabel}`}>{optionContent ?? option}</span>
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
            onNavigate={() => onSelect(option)}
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
