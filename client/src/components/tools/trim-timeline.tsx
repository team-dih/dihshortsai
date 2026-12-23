"use client";

import { useEffect, useState, type RefObject } from "react";
import { SliderPrimitive } from "@/components/ui/slider";
import { filmstrip } from "./process";

const frameCount = 20;
const step = 0.1;

export function clock(seconds: number) {
  const s = Math.floor(seconds);
  const minutes = Math.floor(s / 60) % 60;
  const tail = ":" + String(s % 60).padStart(2, "0");
  return s < 3600 ? minutes + tail : Math.floor(s / 3600) + ":" + String(minutes).padStart(2, "0") + tail;
}

function showFrame(video: HTMLVideoElement | null, time: number) {
  if (!video) return;
  video.pause();
  video.currentTime = time;
}

/** Filmstrip with a handle at each end of the kept section. Dragging a handle shows that frame in the video. */
export function TrimTimeline({ file, duration, video }: { file: File; duration: number; video: RefObject<HTMLVideoElement | null> }) {
  const [[start, end], setRange] = useState<readonly [number, number]>([0, duration]);
  const [frames, setFrames] = useState<string[]>([]);

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        for await (const frame of filmstrip(file, duration, frameCount)) {
          if (!live) return;
          setFrames(current => [...current, frame]);
        }
      } catch {
        // The strip is only a visual aid: trimming still works without the pictures.
      }
    })();
    return () => {
      live = false;
      setFrames([]);
    };
  }, [file, duration]);

  // Playback that starts inside the selection stops at its end and rewinds, so play previews the trimmed clip.
  useEffect(() => {
    const el = video.current;
    if (!el) return;
    let last = el.currentTime;
    const check = () => {
      const now = el.currentTime;
      if (!el.paused && !el.seeking && last >= start && last < end && now >= end && now - last < 1) {
        el.pause();
        el.currentTime = start;
      }
      last = el.currentTime;
    };
    el.addEventListener("timeupdate", check);
    return () => el.removeEventListener("timeupdate", check);
  }, [video, start, end]);

  function change(next: readonly number[], thumb: number) {
    // The last step rarely lands exactly on the end of the video.
    const range = [next[0], next[1] > duration - step ? duration : next[1]] as const;
    setRange(range);
    showFrame(video.current, range[thumb === 1 ? 1 : 0]);
  }

  // Handles stay inside the strip, so positions are measured over its width minus one handle (0.875rem).
  const inset = (share: number) => `calc((100% - 0.875rem) * ${share})`;
  const left = inset(start / duration), right = inset(1 - end / duration);
  return <div className="grid gap-2">
    <div className="flex items-baseline justify-between gap-3">
      <span className="font-medium">Select Trim Range</span>
      <span className="font-mono text-xs text-muted-foreground tabular-nums">
        {clock(start)} - {clock(end)} <span className="text-foreground">({clock(end - start)})</span>
      </span>
    </div>
    <input type="hidden" name="start" value={start} />
    <input type="hidden" name="end" value={end} />
    <SliderPrimitive.Root value={[start, end]} min={0} max={duration} step={step} largeStep={1}
      minStepsBetweenValues={duration > 1 ? 5 : 1} thumbAlignment="edge" thumbCollisionBehavior="none"
      onValueChange={(next, details) => change(next, details.activeThumbIndex)}>
      <SliderPrimitive.Control className="touch-none select-none data-disabled:pointer-events-none data-disabled:opacity-64">
        <SliderPrimitive.Track className="h-20 w-full">
          <div aria-hidden="true" className="absolute inset-0 flex overflow-hidden rounded-xl bg-muted">
            {Array.from({ length: frameCount }, (_, i) => <div key={i} className="h-full min-w-0 flex-1 bg-cover bg-center"
              style={frames[i] ? { backgroundImage: `url(${frames[i]})` } : undefined} />)}
            <div className="absolute inset-y-0 left-0 bg-black/60" style={{ width: left }} />
            <div className="absolute inset-y-0 right-0 bg-black/60" style={{ width: right }} />
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 rounded-xl border-2 border-blue-600" style={{ left, right }} />
          {["Trim start", "Trim end"].map((label, index) => <SliderPrimitive.Thumb key={label} index={index}
            getAriaLabel={() => label} getAriaValueText={(_, value) => value.toFixed(1) + " seconds"}
            className={"grid h-full w-3.5 cursor-ew-resize place-items-center bg-blue-600 outline-none has-focus-visible:ring-2 has-focus-visible:ring-ring "
              + (index ? "rounded-r-xl" : "rounded-l-xl")}>
            <span className="h-8 w-0.5 rounded-full bg-white" />
          </SliderPrimitive.Thumb>)}
        </SliderPrimitive.Track>
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
    <div className="flex justify-between font-mono text-xs text-muted-foreground tabular-nums">
      <span>0:00</span><span>{clock(duration)}</span>
    </div>
  </div>;
}
