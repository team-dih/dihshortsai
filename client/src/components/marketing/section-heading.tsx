import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** The italic Instrument Serif accent used in headings across the site. */
export function Serif({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={
    cn(
      "font-(family-name:--font-instrument-serif) font-normal italic",
      className
    )
  } >{children}</span>;
}

export function SectionHeading({
  eyebrow,
  children,
  description,
  className,
  as: Heading = "h2",
}: {
  eyebrow: string;
  children: ReactNode;
  description?: ReactNode;
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <header className={cn("flex flex-col items-start gap-1", className)}>
      <span className="text-sm font-medium tracking-widest text-muted-foreground">{eyebrow}</span>
      <Heading className="text-3xl font-medium tracking-tight text-foreground sm:text-4xl md:text-5xl">{children}</Heading>
      {description && (
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">{description}</p>
      )}
    </header>
  );
}
