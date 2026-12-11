import { siInstagram, siTiktok, siYoutube } from "simple-icons";
import { cn } from "@/lib/utils";
import { platformInfo, type Platform } from "@/lib/social/platforms";

const icons = { youtube: siYoutube, instagram: siInstagram, tiktok: siTiktok };

/** The platform's logo in its brand colour (TikTok's black follows the text colour so it shows in dark mode). */
export function PlatformIcon({ platform, className }: { platform: Platform; className?: string }) {
  const icon = icons[platform];
  return <svg role="img" aria-label={platformInfo[platform].name} viewBox="0 0 24 24" className={cn("size-4 shrink-0", className)}
    fill={platform === "tiktok" ? "currentColor" : `#${icon.hex}`}>
    <path d={icon.path} />
  </svg>;
}

/** The logo on a small bordered tile, for rows and lists. */
export function PlatformTile({ platform, className }: { platform: Platform; className?: string }) {
  return <span aria-hidden="true" className={cn("grid size-9 shrink-0 place-items-center rounded-lg border bg-background", className)}>
    <PlatformIcon platform={platform} className="size-[18px]" />
  </span>;
}
