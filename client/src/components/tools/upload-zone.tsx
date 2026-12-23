import { Upload } from "lucide-react";

export function UploadZone({ title, formats, accept, onFile }: {
  title: string; formats: string; accept: string; onFile: (file?: File) => void;
}) {
  return <label onDragOver={event => event.preventDefault()} onDrop={event => {
    event.preventDefault();
    onFile(event.dataTransfer.files[0]);
  }} className="flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-[20px] border border-dashed border-foreground/15 bg-muted px-6 py-10 text-center text-sm transition-colors hover:border-foreground/30 focus-within:ring-2 sm:aspect-video">
    <Upload className="size-10 text-muted-foreground" />
    <span className="mt-4 text-base font-medium tracking-tight">{title}</span>
    <span className="mt-1.5 text-muted-foreground">Drag & drop or tap to browse</span>
    <span className="mt-4 text-xs text-muted-foreground">Supports {formats}</span>
    <input className="sr-only" type="file" accept={accept}
      onChange={event => { onFile(event.target.files?.[0]); event.target.value = ""; }} />
  </label>;
}
