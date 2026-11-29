import { ChevronDown, Copy, GripVertical, ImagePlus, Trash2, X, Zap } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { MessageAction } from "./message-action";
import { MessageAudioControl } from "./message-audio-control";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { SortableItemHandle } from "@/components/ui/sortable";
import { Textarea } from "@/components/ui/textarea";
import { runMediaTransaction } from "@/lib/media-store";
import type { MessageAudioRef, VideoProject } from "@/types/fake_text";

type Message = VideoProject["messages"][number];
type Participant = VideoProject["participants"][number];

function senderName(sender: Participant) {
  return sender.displayName.trim() || (sender.role === "outgoing" ? "Outgoing" : "Incoming");
}

function SenderIdentity({ sender }: { sender: Participant }) {
  const name = senderName(sender);
  return <>
    <span aria-hidden="true" className="relative grid size-5 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-[10px] font-semibold text-foreground">
      {sender.avater ? <Image src={sender.avater} alt="" fill sizes="20px" unoptimized className="object-cover" /> : name[0]?.toLocaleUpperCase()}
    </span>
    <span className="truncate">{name}</span>
  </>;
}

export function MessageComposer({ message, index, participants, settings, batchBusy, onEdit, onSaveAudio, onDuplicate, onRemove }: {
  message: Message;
  index: number;
  participants: VideoProject["participants"];
  settings: VideoProject["audio"]["speech"];
  batchBusy: boolean;
  onEdit: (change: Partial<Message>) => void;
  onSaveAudio: (reference: MessageAudioRef) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const sender = participants.find(person => person.role === message.senderId) ?? participants[0];
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [thumbnail, setThumbnail] = useState<{ id: string; url: string }>();
  const imageId = message.image?.id;

  useEffect(() => {
    if (!imageId) return;
    let active = true;
    let url: string | undefined;
    runMediaTransaction<Blob | undefined>("images", "readonly", store => store.get(imageId)).then(file => {
      if (!active || !file) return;
      url = URL.createObjectURL(file);
      setThumbnail({ id: imageId, url });
    }).catch(() => { if (active) setUploadError("Could not open the saved image."); });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [imageId]);

  async function attach(file: File) {
    setUploading(true);
    setUploadError("");
    try {
      const bitmap = await createImageBitmap(file);
      bitmap.close();
      const id = crypto.randomUUID();
      await runMediaTransaction("images", "readwrite", store => store.put(file, id));
      onEdit({ image: { id, name: file.name } });
    } catch {
      setUploadError("Could not open or save this image. Try PNG, JPEG, or WebP.");
    } finally {
      setUploading(false);
    }
  }

  const number = index + 1;
  return (
    <Card size="sm" className="gap-0 bg-background/40 py-0">
      <CardContent className="px-0">
        <div className="flex min-w-0 items-center gap-1 px-1.5 pt-1.5">
          <SortableItemHandle variant="ghost" size="icon-sm" className="text-muted-foreground" aria-label={`Reorder message ${number}`}>
            <GripVertical aria-hidden="true" />
          </SortableItemHandle>
          <span className="text-xs tabular-nums text-muted-foreground">#{number}</span>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="min-w-0 shrink px-1.5" aria-label={`Sender for message ${number}: ${senderName(sender)}`} />}>
              <SenderIdentity sender={sender} />
              <ChevronDown aria-hidden="true" className="text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-48">
              <DropdownMenuRadioGroup value={sender.role} onValueChange={senderId => onEdit({ senderId })}>
                {participants.map(person => <DropdownMenuRadioItem closeOnClick key={person.role} value={person.role}><SenderIdentity sender={person} /></DropdownMenuRadioItem>)}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <div className="ml-auto flex shrink-0">
            <MessageAction label={`Duplicate message ${number}`} onClick={onDuplicate}><Copy aria-hidden="true" /></MessageAction>
            <MessageAction label={`Remove message ${number}`} onClick={onRemove}><Trash2 aria-hidden="true" /></MessageAction>
          </div>
        </div>
        <Textarea rows={1} aria-label={`Message ${number}`} placeholder="Write a message..." value={message.text}
          onChange={event => onEdit({ text: event.target.value })}
          className="min-h-10 max-h-52 resize-none rounded-none border-0 px-3 py-2 focus-visible:ring-0 dark:bg-transparent" />
        {message.image && (
          <div className="mx-3 mb-2 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-md border bg-muted/40 p-1">
            {thumbnail && thumbnail.id === imageId && (
              <Image src={thumbnail.url} width={48} height={40} alt="" unoptimized className="h-10 w-12 shrink-0 rounded-sm object-cover" />
            )}
            <span className="min-w-0 truncate text-xs text-muted-foreground">{message.image.name}</span>
            <MessageAction label={`Remove ${message.image.name}`} disabled={uploading} onClick={() => { setUploadError(""); onEdit({ image: undefined }); }}>
              <X aria-hidden="true" />
            </MessageAction>
          </div>
        )}
        <div role="group" aria-label={`Message ${number} actions`} className="flex min-w-0 flex-wrap items-center gap-0.5 border-t px-2 py-1">
          <Input ref={input} type="file" aria-label="Message image" className="hidden" accept="image/png,image/jpeg,image/webp" onChange={event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void attach(file);
          }} />
          <MessageAction label={message.image ? "Replace image" : "Attach image"} disabled={uploading}
            tooltip={uploading ? "Attaching image" : message.image ? "Replace image" : "Attach image"} onClick={() => input.current?.click()}>
            <ImagePlus aria-hidden="true" />
          </MessageAction>
          <MessageAction label="Vine Boom after message" aria-pressed={!!message.vineBoom} variant={message.vineBoom ? "default" : "ghost"}
            tooltip={message.vineBoom ? "Disable Vine Boom after this message" : "Play Vine Boom after this message"} onClick={() => onEdit({ vineBoom: !message.vineBoom })}>
            <Zap aria-hidden="true" />
          </MessageAction>
          <MessageAudioControl key={JSON.stringify([message.text, message.senderId, sender.voiceId, settings])}
            settings={settings} text={message.text} voiceId={sender.voiceId} audio={message.audio} outdated={message.audioOutdated} batchBusy={batchBusy} onSave={onSaveAudio} />
        </div>
        {uploadError && <p role="alert" className="px-3 pb-2 text-xs text-destructive">{uploadError}</p>}
      </CardContent>
    </Card>
  );
}
