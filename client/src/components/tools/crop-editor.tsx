"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ArrowRight, Crop as CropIcon, FileVideo, Info, Lock, LockOpen, Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { editCrop, fullFrame, guides, moveCrop, resizeCrop, shapeCrop, type Crop, type Frame, type Handle } from "./crop";
import { clock } from "./trim-timeline";

const shapes: [string, number | null][] = [
  ["Free", null], ["16:9", 16 / 9], ["9:16", 9 / 16], ["1:1", 1], ["4:3", 4 / 3], ["4:5", 4 / 5], ["21:9", 21 / 9],
];
const edges: [Handle, string][] = [
  ["n", "inset-x-0 -top-2 h-4 cursor-ns-resize"], ["s", "inset-x-0 -bottom-2 h-4 cursor-ns-resize"],
  ["w", "inset-y-0 -left-2 w-4 cursor-ew-resize"], ["e", "inset-y-0 -right-2 w-4 cursor-ew-resize"],
];
const corners: [Handle, string][] = [
  ["nw", "-top-3 -left-3 cursor-nwse-resize"], ["ne", "-top-3 -right-3 cursor-nesw-resize"],
  ["sw", "-bottom-3 -left-3 cursor-nesw-resize"], ["se", "-right-3 -bottom-3 cursor-nwse-resize"],
];
const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** Space around the video so handles at its edge stay reachable, and the snapping distance. Both in screen pixels. */
const margin = 14, snapReach = 6;

type Props = {
  file: File; url: string; frame?: Frame & { duration: number }; progress?: number; error?: string;
  onFile: (file?: File) => void; onReady: (video: HTMLVideoElement) => void; onInvalid: () => void; onCancel: () => void;
};

/** Crop workspace: the video with rulers and a draggable frame, plus a settings column. Submits left, top, width and height. */
export function CropEditor({ file, url, frame, progress, error, onFile, onReady, onInvalid, onCancel }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ handle: Handle | "move"; x: number; y: number; crop: Crop } | null>(null);
  const [space, setSpace] = useState({ width: 0, height: 0 });
  const [chosen, setCrop] = useState<Crop>();
  const [shape, setShape] = useState<{ name: string; ratio: number | null }>({ name: "Free", ratio: null });
  const [dragging, setDragging] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const busy = progress !== undefined;

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setSpace({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const crop = chosen ?? (frame && fullFrame(frame));
  const scale = frame ? Math.max(0, Math.min((space.width - margin * 2) / frame.width, (space.height - margin * 2) / frame.height)) : 0;
  const box = frame && { width: frame.width * scale, height: frame.height * scale };
  const left = box ? (space.width - box.width) / 2 : 0, top = box ? (space.height - box.height) / 2 : 0;
  const lines = dragging && crop && frame ? guides(crop, frame) : { x: [], y: [] };

  function grab(event: PointerEvent<HTMLDivElement>) {
    if (busy || !crop || event.button) return;
    const handle = ((event.target as HTMLElement).dataset.handle ?? "move") as Handle | "move";
    drag.current = { handle, x: event.clientX, y: event.clientY, crop };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }
  function pullTo(event: PointerEvent<HTMLDivElement>) {
    const from = drag.current;
    if (!from || !frame || !scale) return;
    const dx = (event.clientX - from.x) / scale, dy = (event.clientY - from.y) / scale, reach = snapReach / scale;
    setCrop(from.handle === "move" ? moveCrop(from.crop, dx, dy, frame, reach) :
      resizeCrop(from.crop, from.handle, dx, dy, frame, shape.ratio, reach));
  }
  function drop() {
    drag.current = null;
    setDragging(false);
  }
  function toggle() {
    const el = video.current;
    if (!el) return;
    if (el.paused) void el.play().catch(() => {});
    else el.pause();
  }
  function scrub(seconds: number) {
    if (video.current) video.current.currentTime = seconds;
    setTime(seconds);
  }

  return <div onDragOver={event => event.preventDefault()} onDrop={event => {
    event.preventDefault();
    onFile(event.dataTransfer.files[0]);
  }} className="grid min-w-0 overflow-hidden rounded-xl border text-sm md:h-[clamp(36rem,calc(100svh-13rem),56rem)] md:grid-cols-[minmax(0,1fr)_18rem]">
    <div className="flex h-[65svh] min-w-0 flex-col bg-muted md:h-auto">
      <div className="grid min-h-0 flex-1 grid-cols-[1.25rem_minmax(0,1fr)] grid-rows-[1.25rem_minmax(0,1fr)]">
        <div className="border-r border-b bg-background" />
        <Ruler length={frame?.width} offset={left} scale={scale} from={crop?.x} size={crop?.w} />
        <Ruler vertical length={frame?.height} offset={top} scale={scale} from={crop?.y} size={crop?.h} />
        <div ref={stage} className="relative min-h-0 min-w-0 overflow-hidden">
          <video ref={video} playsInline src={url} className="absolute" style={box ? { left, top, ...box } : { opacity: 0 }}
            onLoadedMetadata={event => onReady(event.currentTarget)} onError={onInvalid}
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onTimeUpdate={event => setTime(event.currentTarget.currentTime)} />
          {box && crop && <div className="absolute overflow-hidden" style={{ left, top, ...box }}>
            {/* One oversized shadow dims everything outside the crop. */}
            <div className="absolute shadow-[0_0_0_9999px_rgb(0_0_0/0.6)]"
              style={{ left: crop.x * scale, top: crop.y * scale, width: crop.w * scale, height: crop.h * scale }} />
          </div>}
          {box && crop && frame && <div tabIndex={0} role="group" aria-label="Crop area. Use the arrow keys to move it."
            className="absolute cursor-move touch-none border border-blue-600 outline-none select-none focus-visible:ring-2 focus-visible:ring-ring"
            style={{ left: left + crop.x * scale, top: top + crop.y * scale, width: crop.w * scale, height: crop.h * scale }}
            onPointerDown={grab} onPointerMove={pullTo} onPointerUp={drop} onPointerCancel={drop} onLostPointerCapture={drop}
            onKeyDown={event => {
              const arrow = arrows[event.key];
              if (!arrow || busy) return;
              event.preventDefault();
              const by = event.shiftKey ? 10 : 1;
              setCrop(moveCrop(crop, arrow[0] * by, arrow[1] * by, frame));
            }}>
            {["left-1/3 inset-y-0 w-px", "left-2/3 inset-y-0 w-px", "top-1/3 inset-x-0 h-px", "top-2/3 inset-x-0 h-px"].map(line =>
              <span key={line} className={cn("pointer-events-none absolute bg-white/30", line)} />)}
            {edges.map(([handle, place]) => <span key={handle} data-handle={handle} className={cn("absolute", place)} />)}
            {corners.map(([handle, place]) => <span key={handle} data-handle={handle} className={cn("absolute grid size-6 place-items-center", place)}>
              <span className="pointer-events-none size-2.5 border border-white bg-blue-600" />
            </span>)}
          </div>}
          {box && <div aria-hidden="true" className="pointer-events-none absolute" style={{ left, top, ...box }}>
            {lines.x.map(line => <span key={line} className="absolute inset-y-0 w-px bg-yellow-400" style={{ left: line * 100 + "%" }} />)}
            {lines.y.map(line => <span key={line} className="absolute inset-x-0 h-px bg-yellow-400" style={{ top: line * 100 + "%" }} />)}
          </div>}
        </div>
      </div>
      {frame && <div className="flex items-center gap-3 border-t bg-background px-3 py-2">
        <Button variant="ghost" size="icon-sm" aria-label={playing ? "Pause" : "Play"} onClick={toggle}>{playing ? <Pause /> : <Play />}</Button>
        <Slider className="flex-1" min={0} max={frame.duration} step={0.1} value={[Math.min(time, frame.duration)]}
          getAriaLabel={() => "Video position"} getAriaValueText={(_, n) => clock(n)}
          onValueChange={n => scrub(typeof n === "number" ? n : n[0])} />
        <span className="font-mono text-xs text-muted-foreground tabular-nums">{clock(time)} / {clock(frame.duration)}</span>
      </div>}
    </div>

    <div className="flex min-h-0 flex-col border-t bg-card md:border-t-0 md:border-l">
      <fieldset disabled={busy} className="min-h-0 min-w-0 flex-1 divide-y overflow-y-auto">
        <Section title="Source" action={<label className="cursor-pointer rounded-sm text-xs text-muted-foreground hover:text-foreground focus-within:ring-2">
          Change<input className="sr-only" type="file" accept="video/*" aria-label="Change video"
            onChange={event => { onFile(event.target.files?.[0]); event.target.value = ""; }} />
        </label>}>
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted"><FileVideo className="size-4 text-muted-foreground" /></span>
            <span className="min-w-0">
              <span className="block truncate font-medium">{file.name}</span>
              <span className="text-xs text-muted-foreground">
                {(file.size / 1e6).toFixed(file.size < 1e6 ? 2 : 1)} MB{frame && ` • ${frame.width}×${frame.height} • ${clock(frame.duration)}`}
              </span>
            </span>
          </div>
        </Section>
        {frame && crop && <>
          <Section title="Aspect ratio" action={<button type="button" aria-pressed={shape.ratio !== null}
            aria-label={shape.ratio === null ? "Lock the current ratio" : "Unlock the ratio"}
            className="cursor-pointer rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setShape(shape.ratio === null ? { name: "", ratio: crop.w / crop.h } : { name: "Free", ratio: null })}>
            {shape.ratio === null ? <LockOpen className="size-3.5" /> : <Lock className="size-3.5" />}
          </button>}>
            <div role="radiogroup" aria-label="Aspect ratio" className="grid grid-cols-4 gap-1.5">
              {shapes.map(([name, ratio]) => <button key={name} type="button" role="radio" aria-checked={shape.name === name}
                className={cn("h-7 cursor-pointer rounded-full text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-64",
                  shape.name === name ? "bg-primary font-medium text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground")}
                onClick={() => {
                  setShape({ name, ratio });
                  if (ratio) setCrop(shapeCrop(crop, ratio, frame));
                }}>{name}</button>)}
            </div>
          </Section>
          <Section title="Crop region" action={<button type="button"
            className="flex cursor-pointer items-center gap-1 rounded-sm text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => { setCrop(undefined); setShape({ name: "Free", ratio: null }); }}><RotateCcw className="size-3" /> Reset</button>}>
            <div className="grid grid-cols-2 gap-2">
              {(["x", "y", "w", "h"] as const).map(field => <Field key={field} label={field.toUpperCase()} value={crop[field]}
                onCommit={value => setCrop(editCrop(crop, field, value, frame, shape.ratio))} />)}
              <div className={cn(tile, "col-span-2")}><span className={tileLabel}>Ratio</span>
                <span className="font-mono text-xs font-medium tabular-nums">{(crop.w / crop.h).toFixed(2)}:1</span></div>
            </div>
          </Section>
          <Section title="Output">
            <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 text-xs tabular-nums">
              <dt className="text-muted-foreground">Original</dt><dd className="font-medium">{frame.width} × {frame.height}</dd>
              <ArrowRight aria-hidden="true" className="col-span-2 size-3 text-muted-foreground" />
              <dt className="text-muted-foreground">Cropped</dt><dd className="font-medium">{crop.w} × {crop.h}</dd>
            </dl>
          </Section>
          <div className="p-4">
            <p className="flex gap-2 rounded-lg bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" /> Drag handles to resize. Move the center to reposition. Snaps to center and thirds (yellow lines).
            </p>
          </div>
          <input type="hidden" name="left" value={crop.x} />
          <input type="hidden" name="top" value={crop.y} />
          <input type="hidden" name="width" value={crop.w} />
          <input type="hidden" name="height" value={crop.h} />
        </>}
      </fieldset>
      <div className="grid gap-3 border-t p-4">
        {error && <p role="alert" className="text-destructive">{error}</p>}
        {busy && <>
          <Progress value={progress} aria-label="Export progress" />
          <Button variant="outline" onClick={onCancel}>Cancel · {progress}%</Button>
        </>}
        <Button type="submit" size="xl" disabled={!frame} loading={busy}
          className="w-full rounded-full border-blue-600 bg-blue-600 text-sm text-white shadow-none before:rounded-full hover:bg-blue-700 sm:text-sm">
          <CropIcon /> Crop Video
        </Button>
      </div>
    </div>
  </div>;
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return <section className="grid gap-3 p-4">
    <div className="flex items-center justify-between">
      <h2 className="text-xs font-medium tracking-widest text-muted-foreground uppercase">{title}</h2>
      {action}
    </div>
    {children}
  </section>;
}

const tile = "grid gap-0.5 rounded-lg bg-muted px-2.5 py-1.5";
const tileLabel = "text-[0.625rem] tracking-wider text-muted-foreground uppercase";

/** Number tile that applies on Enter or when you leave it, so half-typed values never move the crop. */
function Field({ label, value, onCommit }: { label: string; value: number; onCommit: (value: number) => void }) {
  const [draft, setDraft] = useState<string>();
  return <label className={cn(tile, "focus-within:ring-2 focus-within:ring-ring")}>
    <span className={tileLabel}>{label}</span>
    <input inputMode="numeric" className="w-full min-w-0 bg-transparent font-mono text-xs font-medium tabular-nums outline-none"
      value={draft ?? value} onChange={event => setDraft(event.target.value.replace(/\D/g, ""))}
      onBlur={() => {
        if (draft) onCommit(Number(draft));
        setDraft(undefined);
      }}
      onKeyDown={event => {
        if (event.key !== "Enter") return;
        // Enter would otherwise submit the form and start the export.
        event.preventDefault();
        event.currentTarget.blur();
      }} />
  </label>;
}

/** Pixel ruler along one side of the stage, tinted where the crop is. */
function Ruler({ vertical, length = 0, offset, scale, from = 0, size = 0 }: {
  vertical?: boolean; length?: number; offset: number; scale: number; from?: number; size?: number;
}) {
  const step = [50, 100, 200, 400, 800, 1600].find(n => n * scale >= 70) ?? 3200;
  const ticks = scale ? Array.from({ length: Math.floor(length / (step / 2)) + 1 }, (_, i) => i * step / 2) : [];
  const at = (pixels: number) => ({ [vertical ? "top" : "left"]: offset + pixels * scale });
  return <div aria-hidden="true" className={cn("relative overflow-hidden bg-background text-[0.5625rem] leading-none text-muted-foreground tabular-nums select-none", vertical ? "border-r" : "border-b")}>
    <div className={cn("absolute bg-blue-600/20", vertical ? "inset-x-0" : "inset-y-0")} style={{ ...at(from), [vertical ? "height" : "width"]: size * scale }} />
    {ticks.map(tick => {
      const major = tick % step === 0;
      return <span key={tick} className="absolute inset-0" style={at(tick)}>
        <span className={cn("absolute bg-muted-foreground/50", vertical ? "top-0 right-0 h-px" : "bottom-0 left-0 w-px", major ? vertical ? "w-2" : "h-2" : vertical ? "w-1" : "h-1")} />
        {major && <span className={cn("absolute", vertical ? "top-1 left-0.5 [writing-mode:vertical-rl] rotate-180" : "top-0.5 left-1")}>{tick}</span>}
      </span>;
    })}
  </div>;
}
