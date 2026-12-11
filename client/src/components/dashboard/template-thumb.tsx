/* eslint-disable @next/next/no-img-element */
import type { TemplateId } from "@/lib/templates";
import { cn } from "@/lib/utils";

const posters: Record<TemplateId, string> = {
  "fake-text": "/demos/faketext.webp",
  "would-you-rather": "/demos/wyr.webp",
  "auto-captions": "/backgrounds/bg1.mp4.webp",
  "reddit-stories": "/backgrounds/bg2.mp4.webp",
  story: "/backgrounds/bg3.mp4.webp",
};

/** A 9:16 still of what the template produces. */
export function TemplateThumb({ templateId, className }: { templateId: TemplateId; className?: string }) {
  return (
    <span className={cn("relative block aspect-9/16 shrink-0 overflow-hidden rounded-md bg-black ring-1 ring-foreground/10", className)}>
      <img src={posters[templateId]} alt="" loading="lazy" className="size-full object-cover" />
      {templateId === "auto-captions" && (
        <span aria-hidden="true" className="absolute inset-x-0 top-[58%] text-center text-[0.7em] leading-none font-extrabold tracking-tight text-white uppercase [text-shadow:0_1px_3px_#000]">
          nobody <span className="text-[#ffd60a]">skips</span>
        </span>
      )}
      {templateId === "story" && (
        <span aria-hidden="true" className="absolute inset-x-0 top-[48%] text-center text-[0.7em] leading-none font-extrabold tracking-tight text-white uppercase [text-shadow:0_1px_3px_#000]">
          and then <span className="text-[#ffd60a]">she</span>
        </span>
      )}
      {templateId === "reddit-stories" && (
        <span aria-hidden="true" className="absolute inset-x-[9%] top-[36%] grid gap-[0.18em] rounded-[0.3em] bg-white p-[0.35em]">
          <span className="flex items-center gap-[0.2em]">
            <span className="size-[0.6em] rounded-full bg-[#ff4500]" />
            <span className="h-[0.18em] w-[40%] rounded-full bg-[#0f1a1c]/50" />
          </span>
          <span className="h-[0.2em] w-full rounded-full bg-[#0f1a1c]" />
          <span className="h-[0.2em] w-[70%] rounded-full bg-[#0f1a1c]" />
        </span>
      )}
    </span>
  );
}
