/* eslint-disable @next/next/no-img-element */
import type { TemplateId } from "@/lib/templates";
import { cn } from "@/lib/utils";

const posters: Record<TemplateId, string> = {
  "fake-text": "/demos/faketext.webp",
  "would-you-rather": "/demos/wyr.webp",
  "auto-captions": "/backgrounds/bg1.mp4.webp",
  "reddit-stories": "/backgrounds/bg2.mp4.webp",
  story: "/backgrounds/bg3.mp4.webp",
  "top-5": "/backgrounds/bg2.mp4.webp",
  "split-screen": "/backgrounds/bg3.mp4.webp",
};

/** A 9:16 still of what the template produces. */
export function TemplateThumb({ templateId, className, eager }: { templateId: TemplateId; className?: string; eager?: boolean }) {
  return (
    <span className={cn("relative block aspect-9/16 shrink-0 overflow-hidden rounded-md bg-black ring-1 ring-foreground/10", className)}>
      <img src={posters[templateId]} alt="" loading={eager ? "eager" : "lazy"} className="size-full object-cover" />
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
      {templateId === "split-screen" && <>
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-br from-[#2a2f3d] to-[#14161d]" />
        <span aria-hidden="true" className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-[0.55em] leading-none font-extrabold tracking-tight text-white uppercase [text-shadow:0_1px_3px_#000]">
          wait for <span className="text-[#ffd60a]">it</span>
        </span>
      </>}
      {templateId === "top-5" && (
        <span aria-hidden="true" className="absolute inset-x-[8%] top-[8%] grid gap-[0.2em] text-[0.42em] leading-none font-extrabold text-white uppercase [text-shadow:0_1px_2px_#000]">
          <span className="justify-self-center rounded-[0.25em] bg-white px-[0.3em] py-[0.15em] text-black [text-shadow:none]">Top 5</span>
          {["#ffd23f", "#d9dde3", "#e0904a", "#fff", "#fff"].map((color, index) => (
            <span key={color + index} className="flex items-center gap-[0.25em]"><span style={{ color }}>{index + 1}.</span><span className="h-[0.35em] rounded-full bg-white/80" style={{ width: `${70 - index * 9}%` }} /></span>
          ))}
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
