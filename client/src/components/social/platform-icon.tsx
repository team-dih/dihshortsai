import Image from "next/image";
import { cn } from "@/lib/utils";
import { platformInfo, type Platform } from "@/lib/social/platforms";

/** The platform's logo in its brand colour, with a light TikTok mark in dark mode. */
export function PlatformIcon({ platform, className }: { platform: Platform; className?: string }) {
  return (
    <Image src={`/brand/${platform}.png`} alt={platformInfo[platform].name} width={16} height={16} unoptimized
      className={cn("size-4 shrink-0", platform === "tiktok" && "dark:invert", className)} />
  );
}

/** The logo on a small bordered tile, for rows and lists. */
export function PlatformTile({ platform, className }: { platform: Platform; className?: string }) {
  return <span aria-hidden="true" className={cn("grid size-9 shrink-0 place-items-center rounded-lg border bg-background", className)}>
    <PlatformIcon platform={platform} className="size-[18px]" />
  </span>;
}
