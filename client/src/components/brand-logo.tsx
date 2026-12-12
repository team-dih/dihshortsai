import Image from "next/image";
import { cn } from "@/lib/utils";

export function BrandLogo({ mark = false, format = "svg", alt = "Cliploom", className }: {
  mark?: boolean;
  format?: "svg" | "png";
  alt?: string;
  className?: string;
}) {
  return (
    <Image
      src={`/brand/cliploom-${mark ? "icon" : "logo"}.${format}`}
      alt={alt}
      width={mark ? 100 : 163}
      height={mark ? 100 : 34}
      className={cn("h-6 w-auto shrink-0 brightness-0 dark:brightness-100", className)}
    />
  );
}
