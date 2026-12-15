"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogPopup, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { toastManager } from "@/components/ui/toast";
import { clearMedia } from "@/lib/media-store";
import { useProjectStore } from "@/lib/project-store";

const storageChanged = "storage-changed";

function deleteDatabase(name: string) {
  return new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(name);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    // Another tab still has it open: it is deleted once that tab closes it.
    request.onblocked = () => resolve();
  });
}

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(0, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Shows how much this site stores in the browser. */
export function StorageUsage() {
  const [usage, setUsage] = useState<string>();
  const projects = useProjectStore(state => state.projects.length);
  useEffect(() => {
    const measure = () => void navigator.storage?.estimate().then(({ usage = 0 }) => setUsage(formatBytes(usage)));
    measure();
    window.addEventListener(storageChanged, measure);
    return () => window.removeEventListener(storageChanged, measure);
  }, [projects]);
  return <span className="text-sm text-muted-foreground tabular-nums">{usage ?? "…"}</span>;
}

/** A destructive action behind a confirmation dialog. */
function ConfirmDelete({ label, title, description, onConfirm }: {
  label: string; title: string; description: string; onConfirm: () => Promise<void> | void;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  async function confirm() {
    setPending(true);
    try {
      await onConfirm();
      setOpen(false);
      window.dispatchEvent(new Event(storageChanged));
      toastManager.add({ type: "success", title: `${label} done.` });
    } catch {
      toastManager.add({ type: "error", title: "Could not delete. Try again." });
    } finally {
      setPending(false);
    }
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="destructive-outline" size="sm" />}>
        <Trash2 aria-hidden="true" /> {label}
      </DialogTrigger>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
          <Button variant="destructive" loading={pending} onClick={() => void confirm()}>{label}</Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}

export function DeleteUploads() {
  return <ConfirmDelete label="Delete uploads" title="Delete uploaded and generated files?"
    description="Removes uploaded backgrounds, pictures, music and generated voiceovers from this browser. Projects stay, but they'll need these files re-added or regenerated."
    onConfirm={() => clearMedia()} />;
}

export function DeleteProjects() {
  return <ConfirmDelete label="Delete projects" title="Delete all projects?"
    description="Removes every project saved in this browser. This can't be undone."
    onConfirm={() => { useProjectStore.setState({ projects: [] }); }} />;
}

export function DeleteEverything() {
  return <ConfirmDelete label="Delete all data" title="Delete all site data?"
    description="Removes every project, every uploaded or generated file and the downloaded captioning model from this browser. This can't be undone."
    onConfirm={async () => {
      useProjectStore.setState({ projects: [] });
      await Promise.all(["shorts-studio-media", "whisper-web"].map(deleteDatabase));
      if ("caches" in window) for (const key of await caches.keys()) await caches.delete(key);
    }} />;
}
