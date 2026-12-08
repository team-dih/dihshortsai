"use client";

import { Check, Crop, Film, Pause, Play, Upload, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type RefObject } from "react";

import { centeredBackgroundCrop, CropVideo, useBackgroundUrl } from "@/components/editor/background-preview";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogPanel, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { readBackgroundThumbnail, saveBackgroundFile } from "@/lib/background-files";
import type { BackgroundClip, BackgroundCrop, BackgroundVideo, VideoProject } from "@/types/fake_text";

type Background = VideoProject["background"];
type Draft = { video: BackgroundVideo; crop?: BackgroundCrop; file?: File };

function BackgroundThumbnail({ video }: { video: BackgroundVideo }) {
  const id = video.source === "upload" ? video.id : null;
  const [uploaded, setUploaded] = useState<{ id: string; url: string }>();
  const src = video.source === "library" ? video.url + ".webp" : uploaded?.id === id ? uploaded?.url : undefined;
  const [failed, setFailed] = useState("");
  useEffect(() => {
    if (!id) return;
    let active = true;
    let url: string | undefined;
    readBackgroundThumbnail(id).then(blob => {
      if (!active || !blob) return;
      url = URL.createObjectURL(blob);
      setUploaded({ id, url });
    }).catch(() => {});
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id]);
  return src && failed !== src
    ? <Image src={src} alt="" fill unoptimized sizes="160px" className="object-cover" onError={() => setFailed(src)} />
    : <Film aria-hidden="true" className="size-5 text-muted-foreground" />;
}

function BackgroundLibraryCard({ clip, selected, previewing, onSelect, onPreviewError, onTogglePreview }: {
  clip: BackgroundClip;
  selected: boolean;
  previewing: boolean;
  onSelect: () => void;
  onPreviewError: () => void;
  onTogglePreview: () => void;
}) {
  return (
    <div className="group relative min-w-0">
      <Button type="button" variant="outline" aria-pressed={selected}
        className="h-auto sm:h-auto w-full flex-col items-stretch gap-1 border-border p-1 aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary dark:aria-pressed:border-primary"
        onClick={onSelect}>
        <span className="relative grid aspect-[3/4] w-full place-items-center overflow-hidden rounded-md bg-muted">
          <BackgroundThumbnail video={{ source: "library", ...clip }} />
          {previewing && <video src={clip.url} autoPlay loop muted playsInline aria-hidden="true"
            className="absolute inset-0 size-full bg-muted object-contain" onError={onPreviewError} />}
        </span>
        <span className="truncate px-1 text-left text-xs" title={clip.name}>{clip.name}</span>
      </Button>
      {selected && <span className="pointer-events-none absolute top-2 left-2 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
        <Check aria-hidden="true" className="size-3.5" />
      </span>}
      <Button type="button" size="icon-sm" variant="secondary"
        className={previewing ? "absolute top-2 right-2" : "absolute top-2 right-2 pointer-fine:opacity-0 group-hover:opacity-100 focus-visible:opacity-100"}
        aria-label={`${previewing ? "Pause" : "Play"} preview of ${clip.name}`} onClick={onTogglePreview}>
        {previewing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
      </Button>
    </div>
  );
}

async function captureThumbnail(video: HTMLVideoElement) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 320 / Math.max(video.videoWidth, video.videoHeight));
  canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
  canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
  canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob | undefined>(resolve => canvas.toBlob(blob => resolve(blob ?? undefined), "image/webp", 0.8));
}

function BackgroundCropDialog({ draft, onCancel, onSave }: {
  draft: Draft;
  onCancel: () => void;
  onSave: (background: Background) => void;
}) {
  const url = useBackgroundUrl(draft.video, draft.file);
  const video = useRef<HTMLVideoElement>(null);
  const [crop, setCrop] = useState(draft.crop ?? centeredBackgroundCrop);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function confirm() {
    setSaving(true);
    setError("");
    try {
      if (draft.file && draft.video.source === "upload") {
        const thumbnail = video.current ? await captureThumbnail(video.current).catch(() => undefined) : undefined;
        await saveBackgroundFile(draft.video.id, draft.file, thumbnail);
      }
      onSave({ ...draft.video, crop });
    } catch {
      setError("Could not save this video in browser storage.");
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onCancel(); }}>
      <DialogContent showCloseButton={!saving}>
        <DialogHeader>
          <DialogTitle>Crop background video</DialogTitle>
          <DialogDescription>Adjust the framing for the 9:16 video.</DialogDescription>
        </DialogHeader>
        <DialogPanel className="grid gap-4">
        <div className="relative aspect-[9/16] w-[min(11rem,24dvh)] justify-self-center overflow-hidden rounded-lg bg-muted">
          {url && (
            <CropVideo
              ref={video}
              src={url}
              crop={crop}
              preload="auto"
              loop
              aria-label="9:16 crop preview"
              onLoadedData={(event) => {
                if (event.currentTarget.videoWidth > 0) setReady(true);
                else setError("This file does not contain video.");
              }}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onError={() => {
                setReady(false);
                setError("This video could not be played. Choose a different file.");
              }}
            />
          )}
        </div>
        <Button type="button" variant="outline" size="sm" className="justify-self-center" disabled={!ready} onClick={() => {
          if (video.current?.paused) void video.current.play().catch(() => setError("Could not play this video."));
          else video.current?.pause();
        }}>{playing ? "Pause preview" : "Play preview"}</Button>
        <div className="grid gap-2">
          {([
            ["zoom", "Zoom", 1, 4, 0.01],
            ["horizontal", "Horizontal position", 0, 100, 1],
            ["vertical", "Vertical position", 0, 100, 1],
          ] as const).map(([field, label, min, max, step]) => (
            <div className="grid gap-1" key={field}>
              <Label htmlFor={`background-crop-${field}`}>{label}</Label>
              <Input id={`background-crop-${field}`} type="range" min={min} max={max} step={step} value={crop[field]} disabled={!ready || saving} onChange={(event) => {
                const value = event.currentTarget.valueAsNumber;
                setCrop((current) => ({ ...current, [field]: value }));
              }} />
            </div>
          ))}
        </div>
        {url === null && <p role="alert" className="text-destructive">This uploaded video is unavailable.</p>}
        {error && <p role="alert" className="text-destructive">{error}</p>}
        </DialogPanel>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={saving} onClick={onCancel}>Cancel</Button>
          <Button type="button" disabled={!ready || saving} onClick={() => void confirm()}>
            {saving ? "Saving…" : "Use background"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function BackgroundPanel({ background, clips, libraryUnavailable, uploadInput, onChange }: {
  background: Background;
  clips?: BackgroundClip[];
  libraryUnavailable?: boolean;
  uploadInput: RefObject<HTMLInputElement | null>;
  onChange: (background: Background) => void;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const current = "crop" in background ? background : null;

  function upload(file: File) {
    setError("");
    if (!file.type.startsWith("video/") && !/\.(mp4|m4v|mov|webm|ogv)$/i.test(file.name)) {
      setError("Choose a video file.");
      return;
    }
    setPreview("");
    setDraft({ file, video: { source: "upload", id: crypto.randomUUID(), name: file.name } });
  }

  return (
    <div className="grid gap-3">
      {current && (
        <Card className="gap-3 py-3 text-sm py-1.5">
          <CardContent className="px-3 py-0 flex min-w-0 items-center gap-2 px-2">
            <span className="relative grid h-10 w-8 shrink-0 place-items-center overflow-hidden rounded-md bg-muted">
              <BackgroundThumbnail key={current.source === "library" ? current.url : current.id} video={current} />
            </span>
            <p className="min-w-0 flex-1 truncate text-sm font-medium" title={current.name}>{current.name}</p>
            <Button size="sm" variant="outline" onClick={() => { setPreview(""); setDraft({ video: current, crop: current.crop }); }}>
              <Crop aria-hidden="true" /> Crop
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label="Remove background" title="Remove background"
              onClick={() => onChange({ source: "none" })}><X aria-hidden="true" /></Button>
          </CardContent>
        </Card>
      )}
      <Input ref={uploadInput} hidden aria-label="Upload background video" type="file" accept="video/*,.m4v,.mov" onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file) upload(file);
      }} />
      <section aria-label="Background library" aria-busy={!clips} className={dragging ? "@container rounded-lg outline-2 outline-offset-4 outline-ring" : "@container"}
        onDragEnter={event => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          dragDepth.current++;
          setDragging(true);
        }}
        onDragOver={event => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
        }}
        onDragLeave={() => {
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (!dragDepth.current) setDragging(false);
        }}
        onDrop={event => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          dragDepth.current = 0;
          setDragging(false);
          const file = event.dataTransfer.files[0];
          if (file) upload(file);
        }}>
        <div className="grid grid-cols-3 gap-2 @min-[420px]:grid-cols-4">
          {!clips && [0, 1].map(slot => (
            <div key={slot} aria-hidden="true" className="grid gap-1.5 rounded-lg border p-1">
              <Skeleton className="aspect-[3/4] w-full" />
              <Skeleton className="mx-auto h-3 w-2/3" />
            </div>
          ))}
          {clips?.map(clip => (
            <BackgroundLibraryCard key={clip.url} clip={clip}
              selected={current?.source === "library" && current.url === clip.url}
              previewing={preview === clip.url}
              onSelect={() => {
                if (current?.source === "library" && current.url === clip.url) return;
                onChange({ source: "library", ...clip, crop: centeredBackgroundCrop });
              }}
              onPreviewError={() => { setPreview(""); setError("Could not play this preview."); }}
              onTogglePreview={() => { setError(""); setPreview(preview === clip.url ? "" : clip.url); }} />
          ))}
          <Button type="button" variant="outline" aria-label="Upload a video" onClick={() => uploadInput.current?.click()}
            className="h-auto sm:h-auto w-full flex-col items-stretch gap-1 border-dashed p-1">
            <span className="grid aspect-[3/4] w-full place-items-center rounded-md bg-muted/40 text-muted-foreground">
              <Upload aria-hidden="true" className="size-5" />
            </span>
            <span className="text-xs">Upload</span>
          </Button>
        </div>
      </section>
      {libraryUnavailable && <p role="alert" className="text-sm text-destructive">Background library unavailable.</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {draft && (
        <BackgroundCropDialog draft={draft} onCancel={() => setDraft(null)} onSave={selection => {
          onChange(selection);
          setDraft(null);
        }} />
      )}
    </div>
  );
}
