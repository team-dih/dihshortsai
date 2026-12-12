import Image from "next/image";
import { cn } from "@/lib/utils";

export function BrandLogo({ mark = false, alt = "Cliploom", className }: {
  mark?: boolean;
  alt?: string;
  className?: string;
}) {
  return (
    <Image
      src={mark ? "/brand/cliploom-icon.svg" : "/brand/cliploom-logo.svg"}
      alt={alt}
      width={mark ? 100 : 163}
      height={mark ? 100 : 34}
      className={cn("h-6 w-auto shrink-0 brightness-0 dark:brightness-100", className)}
    />
  );
}
