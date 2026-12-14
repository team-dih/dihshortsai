"use client";

import { useCallback, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogPanel, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const size = 384;

export function AvatarCropDialog({ image, onCancel, onSave }: {
  image: HTMLImageElement;
  onCancel: () => void;
  onSave: (avatar: string) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [horizontal, setHorizontal] = useState(50);
  const [vertical, setVertical] = useState(50);
  const cropSize = Math.min(image.naturalWidth, image.naturalHeight) / zoom;
  const left = (image.naturalWidth - cropSize) * horizontal / 100;
  const top = (image.naturalHeight - cropSize) * vertical / 100;

  // Draws the crop onto a canvas. A callback ref, because the dialog mounts the preview canvas after
  // its first render (portal + open animation): an effect would run before it exists and leave it blank.
  const draw = useCallback((canvas: HTMLCanvasElement | null) => {
    const context = canvas?.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, size, size);
    context.drawImage(image, left, top, cropSize, cropSize, 0, 0, size, size);
  }, [image, left, top, cropSize]);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onCancel(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Crop profile picture</DialogTitle>
          <DialogDescription>Adjust the zoom and position within the square preview.</DialogDescription>
        </DialogHeader>
        <DialogPanel className="grid gap-4">
        <canvas
          ref={draw}
          width={size}
          height={size}
          role="img"
          aria-label="Square crop preview"
          className="aspect-square w-full max-w-64 justify-self-center rounded-lg bg-muted ring-1 ring-border"
        />
        <div className="grid gap-2">
          <Label htmlFor="avatar-zoom">Zoom</Label>
          <Input id="avatar-zoom" type="range" min={1} max={4} step={0.01} value={zoom} onChange={(event) => setZoom(event.currentTarget.valueAsNumber)} />
          <Label htmlFor="avatar-horizontal">Horizontal position</Label>
          <Input id="avatar-horizontal" type="range" min={0} max={100} value={horizontal} disabled={image.naturalWidth === cropSize} onChange={(event) => setHorizontal(event.currentTarget.valueAsNumber)} />
          <Label htmlFor="avatar-vertical">Vertical position</Label>
          <Input id="avatar-vertical" type="range" min={0} max={100} value={vertical} disabled={image.naturalHeight === cropSize} onChange={(event) => setVertical(event.currentTarget.valueAsNumber)} />
        </div>
        </DialogPanel>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
          <Button type="button" onClick={() => {
            const canvas = document.createElement("canvas");
            canvas.width = size;
            canvas.height = size;
            draw(canvas);
            onSave(canvas.toDataURL("image/webp", 0.9));
          }}>Use picture</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
