import { ChevronDown, GripVertical, ImagePlus, Settings2, Trash2, X, Zap } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { MessageAction } from "./message-action";
import { MessageAudioControl } from "./message-audio-control";
import { SettingsPopover, SettingsPopoverTrigger } from "./settings-popover";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Menu, MenuPopup, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/ui/menu";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { SortableItemHandle } from "@/components/ui/sortable";
import { Textarea } from "@/components/ui/textarea";
import { readCachedMedia, runMediaTransaction } from "@/lib/media-store";
import { maxVoiceEndTrimMs } from "@/lib/reel-timeline";
import type { MessageAudioRef, VideoProject } from "@/types/fake_text";

type Message = VideoProject["messages"][number];
type Participant = VideoProject["participants"][number];

function senderName(sender: Participant) {
  return sender.displayName.trim() || (sender.role === "outgoing" ? "Outgoing" : "Incoming");
}

function SenderIdentity({ sender }: { sender: Participant }) {
  const name = senderName(sender);
  return <span className="flex min-w-0 items-center gap-2">
    <span aria-hidden="true" className="relative grid size-5 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-[10px] font-semibold text-foreground ring-1 ring-border">
      {sender.avater ? <Image src={sender.avater} alt="" fill sizes="20px" unoptimized className="object-cover" /> : name[0]?.toLocaleUpperCase()}
    </span>
    <span className="min-w-0 truncate">{name}</span>
  </span>;
}

export function MessageComposer({ message, index, participants, settings, batchBusy, defaultTrimMs, onEdit, onSaveAudio, onRemove }: {
  message: Message;
  index: number;
  participants: VideoProject["participants"];
  settings: VideoProject["audio"]["speech"];
  batchBusy: boolean;
  onEdit: (change: Partial<Message>) => void;
  onSaveAudio: (reference: MessageAudioRef) => void;
  defaultTrimMs: number;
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
    readCachedMedia<Blob>("images", imageId).then(file => {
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
      onEdit({ image: { id, name: file.name }, text: "", audioOutdated: undefined });
    } catch {
      setUploadError("Could not open or save this image. Try PNG, JPEG, or WebP.");
    } finally {
      setUploading(false);
    }
  }

  const number = index + 1;
  const trimMs = Math.min(maxVoiceEndTrimMs, message.trimVoiceEndMs ?? defaultTrimMs);
  return (
    <Card className="gap-3 py-3 text-sm gap-0 bg-card py-0">
      <CardContent className="px-3 py-0 px-0">
        <div className="flex min-w-0 items-center gap-1 px-1.5 pt-1.5">
          <SortableItemHandle variant="ghost" size="icon-sm" className="text-muted-foreground" aria-label={`Reorder message ${number}`}>
            <GripVertical aria-hidden="true" />
          </SortableItemHandle>
          <span className="text-xs tabular-nums text-muted-foreground">#{number}</span>
          <Menu>
            <MenuTrigger render={<Button variant="ghost" size="sm" className="min-w-0 max-w-56 shrink gap-1.5 px-1.5" aria-label={`Sender for message ${number}: ${senderName(sender)}`} />}>
              <SenderIdentity sender={sender} />
              <ChevronDown aria-hidden="true" className="size-3.5 text-muted-foreground" />
            </MenuTrigger>
            <MenuPopup align="start" className="w-56">
              <MenuRadioGroup value={sender.role} onValueChange={senderId => onEdit({ senderId })}>
                {participants.map(person => <MenuRadioItem closeOnClick key={person.role} value={person.role} className="min-h-9 sm:min-h-8">
                  <SenderIdentity sender={person} />
                </MenuRadioItem>)}
              </MenuRadioGroup>
            </MenuPopup>
          </Menu>
          <div className="ml-auto flex shrink-0">
            <SettingsPopover align="end" title="Message settings"
              trigger={<SettingsPopoverTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Message ${number} settings`} />}>
                <Settings2 aria-hidden="true" />
              </SettingsPopoverTrigger>}>
              <div className="flex flex-col gap-2">
                <div className="flex justify-between gap-2 text-sm">
                  <span>Voice end trim</span>
                  <span className="tabular-nums text-muted-foreground">{trimMs} ms</span>
                </div>
                <Slider min={0} max={maxVoiceEndTrimMs} step={50}
                  value={[trimMs]}
                  getAriaLabel={() => "Voice end trim"} getAriaValueText={(_, value) => `${value} milliseconds`}
                  onValueChange={value => onEdit({ trimVoiceEndMs: Array.isArray(value) ? value[0] : value })} />
              </div>
              <Button variant="outline" size="sm" className="self-start"
                disabled={message.trimVoiceEndMs === undefined}
                onClick={() => onEdit({ trimVoiceEndMs: undefined })}>Use project default</Button>
            </SettingsPopover>
            <MessageAction label={`Remove message ${number}`} onClick={onRemove}><Trash2 aria-hidden="true" /></MessageAction>
          </div>
        </div>
        {!message.image && <Textarea rows={1} aria-label={`Message ${number}`} placeholder="Write a message..." value={message.text}
          onChange={event => onEdit({ text: event.target.value })}
          className="min-h-10 max-h-52 resize-none rounded-none border-0 px-3 py-2 focus-visible:ring-0 dark:bg-transparent" />}
        {message.image && (
          <div className="mx-3 mb-2 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-md border bg-muted/40 p-1">
            {thumbnail && thumbnail.id === imageId && (
              <Image src={thumbnail.url} width={48} height={40} alt="" unoptimized className="h-10 w-12 shrink-0 rounded-sm object-cover" />
            )}
            <span className="min-w-0 truncate text-xs text-muted-foreground">{message.image.name}</span>
            <MessageAction label={`Remove ${message.image.name}`} disabled={uploading} onClick={() => { setUploadError(""); onEdit({ image: undefined, text: "", audioOutdated: undefined }); }}>
              <X aria-hidden="true" />
            </MessageAction>
          </div>
        )}
        <div role="group" aria-label={`Message ${number} actions`} className="flex min-w-0 flex-wrap items-center gap-0.5 rounded-b-[inherit] border-t bg-muted/40 px-2 py-1">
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
          {!message.image && <MessageAudioControl key={JSON.stringify([message.text, message.senderId, sender.voiceId, settings])}
            settings={settings} effect={sender.effects} text={message.text} voiceId={sender.voiceId} audio={message.audio} outdated={message.audioOutdated} batchBusy={batchBusy} onSave={onSaveAudio} />}
        </div>
        {uploadError && <p role="alert" className="px-3 pb-2 text-xs text-destructive">{uploadError}</p>}
      </CardContent>
    </Card>
  );
}
