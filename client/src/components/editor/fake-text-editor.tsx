"use client";

import { editorSections } from "./editor-sections";

import { AudioLines, ImagePlus, MessageSquare, Pencil, Plus, RotateCcw, Upload } from "lucide-react";
import NextImage from "next/image";
import { useEffect, useRef, useState } from "react";
import { showSpeechifyNotice } from "./speechify-notice";

import { AvatarCropDialog } from "@/components/editor/avatar-crop-dialog";
import { BackgroundPanel } from "@/components/editor/background-panel";
import { centeredBackgroundCrop } from "@/components/editor/background-preview";
import { useReel } from "@/components/editor/use-reel";
import { defaultMessageEasing, defaultMessageTransitionMs, defaultVoiceEndTrimMs, maxMessageDelayMs, maxMessageTransitionMs, maxVoiceEndTrimMs, messageEasings, type MessageEasing } from "@/lib/reel-timeline";
import { EditorLayout } from "@/components/editor/editor-layout";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/ui/select";

const messageWeightOptions = [
  { value: 400, label: "Regular" }, { value: 500, label: "Medium" }, { value: 600, label: "Semibold" }, { value: 700, label: "Bold" },
];
import { defaultChatBorderRadius, defaultChatWidth, defaultMessageFontWeight, defaultMessageTextSize } from "@/lib/reel-timeline";
import { isElevenVoice, restoreElevenLabs, useElevenLabs } from "@/lib/elevenlabs";
import { DeliverySettings } from "./delivery-settings";
import { defaultSpeechSettings, validVoice } from "@/lib/speech-config";
import { AudioPanel } from "./audio-panel";
import { VoiceSelector } from "@/components/editor/voice-selector";
import { GenerateScriptDialog } from "./generate-script-dialog";
import { MessageComposer } from "./message-composer";
import type { GeneratedScripts } from "@/lib/ai-script";
import { formatCredits } from "@/lib/pricing";
import { attachMessageAudio, generateMessageAudio, messageAudioHint, voiceoverCredits } from "@/lib/message-audio";
import { withPlan } from "@/components/pricing-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Sortable, SortableItem } from "@/components/ui/sortable";
import type { BackgroundClip, VideoProject } from "@/types/fake_text";

const sidebarItems = editorSections.flatMap((section) => [...section.items]);
type EditorSection = (typeof sidebarItems)[number]["id"];

const descriptions: Record<EditorSection, string> = {
  participants: "Set up the two people in the conversation.",
  conversation: "Write messages and drag the handles to change their order.",
  background: "Choose the backdrop for this project.",
  appearance: "Set where the chat sits within the video frame.",
  timing: "Control when messages appear and when their voices begin.",
  audio: "Set voiceover preferences for this project.",
};

type EditorProps = {
  project: VideoProject;
  update: (change: (project: VideoProject) => VideoProject) => void;
};

type Participant = VideoProject["participants"][number];
type Message = VideoProject["messages"][number];

function participantLabel(participant: Participant) {
  return participant.role === "incomming" ? "Incoming" : "Outgoing";
}

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((word) => word[0].toLocaleUpperCase()).join("") || "🙂";
}

function ParticipantsPanel({ project, update }: EditorProps) {
  const elevenConnected = useElevenLabs(state => state.connected);
  const avatarInputs = useRef<(HTMLInputElement | null)[]>([]);
  const uploadRequest = useRef(0);
  const [crop, setCrop] = useState<{ index: number; image: HTMLImageElement } | null>(null);
  const [uploadError, setUploadError] = useState<number | null>(null);

  async function openCrop(index: number, file: File) {
    const request = ++uploadRequest.current;
    setUploadError(null);
    const url = URL.createObjectURL(file);
    try {
      const image = new window.Image();
      image.src = url;
      await image.decode();
      if (request === uploadRequest.current) setCrop({ index, image });
    } catch {
      if (request === uploadRequest.current) setUploadError(index);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function updateParticipant(index: number, fields: Partial<Participant>) {
    update((current) => {
      const participants = [...current.participants] as VideoProject["participants"];
      participants[index] = { ...participants[index], ...fields };
      const previous = current.participants[index];
      const messages = participants[index].voiceId === previous.voiceId && participants[index].speech === previous.speech ? current.messages
        : current.messages.map(message => message.senderId === previous.role ? { ...message, audio: undefined, audioOutdated: Boolean(message.audio || message.audioOutdated) } : message);
      return { ...current, participants, messages };
    });
  }

  return (
    <div className="@container">
      <div className="grid gap-3 @md:grid-cols-2">
        {project.participants.map((participant, index) => {
          const role = participantLabel(participant);
          const avatarAction = participant.avater ? "Change picture" : "Upload picture";
          return (
            <Card key={participant.role} className="gap-3 py-3 text-sm min-w-0 rounded-2xl bg-card ring-1 ring-border">
              <CardContent className="px-3 py-0 grid min-w-0 gap-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-xs font-semibold">
                    <span aria-hidden="true" className={`size-1.5 rounded-full ${role === "Incoming" ? "bg-muted-foreground" : "bg-blue-400"}`} />
                    {role}
                  </h2>
                  {participant.avater && (
                    <Button type="button" variant="ghost" size="xs" aria-label={`Remove ${role.toLowerCase()} picture`}
                      onClick={() => updateParticipant(index, { avater: null })}>Remove picture</Button>
                  )}
                </div>
                <input ref={input => { avatarInputs.current[index] = input; }} type="file" accept="image/*" hidden
                  onChange={event => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void openCrop(index, file);
                  }} />
                <div className="flex items-center gap-2">
                  <Button type="button" variant="secondary" aria-label={avatarAction} title={avatarAction}
                    className="size-10! shrink-0 overflow-hidden rounded-full p-0! hover:ring-2 hover:ring-ring/50"
                    onClick={() => avatarInputs.current[index]?.click()}>
                    {participant.avater
                      ? <NextImage src={participant.avater} alt="" width={40} height={40} unoptimized className="size-full object-cover" />
                      : <span aria-hidden="true">{initials(participant.displayName)}</span>}
                  </Button>
                  <div className="grid min-w-0 flex-1 justify-items-start">
                    <label className="group flex max-w-full cursor-text items-center gap-1 rounded-md hover:bg-muted focus-within:ring-2 focus-within:ring-ring">
                      <Input aria-label={`${role} display name`} placeholder="Display name" value={participant.displayName}
                        className="h-7 w-auto max-w-full min-w-0 [field-sizing:content] border-0 px-1 font-semibold focus-visible:ring-0 dark:bg-transparent"
                        onChange={event => updateParticipant(index, { displayName: event.target.value })} />
                      <Pencil aria-hidden="true" className="mr-1 size-3 shrink-0 text-muted-foreground group-focus-within:hidden" />
                    </label>
                    <Button type="button" variant="ghost" size="xs" className="px-1 font-normal text-muted-foreground hover:text-foreground"
                      onClick={() => avatarInputs.current[index]?.click()}>{!participant.avater && <ImagePlus aria-hidden="true" />} {participant.avater ? "Change photo" : "Add photo"}</Button>
                  </div>
                </div>
                {uploadError === index && <p role="alert" className="text-sm text-destructive">This image could not be opened. Choose another picture.</p>}
                <VoiceSelector value={participant.voiceId} onChange={voiceId => updateParticipant(index, { voiceId })}
                  settings={participant.voiceId && (!elevenConnected || isElevenVoice(participant.voiceId)) ? <DeliverySettings voiceId={participant.voiceId}
                    settings={participant.speech ?? project.audio.speech ?? defaultSpeechSettings}
                    onChange={speech => updateParticipant(index, { speech })}
                    effect={participant.effects} onEffectChange={effects => updateParticipant(index, { effects })} /> : undefined} />
              </CardContent>
            </Card>
          );
        })}
      </div>
      {crop && (
        <AvatarCropDialog
          image={crop.image}
          onCancel={() => setCrop(null)}
          onSave={(avater) => {
            updateParticipant(crop.index, { avater });
            setCrop(null);
          }}
        />
      )}
    </div>
  );
}

function ConversationPanel({ project, update }: EditorProps) {
  const elevenConnected = useElevenLabs(state => state.connected);
  const [progress, setProgress] = useState("");
  const [batchError, setBatchError] = useState("");
  const [generatingId, setGeneratingId] = useState<string>();
  const pending = project.messages.flatMap((message, index) => {
    if (message.image || message.audio || !message.text.trim()) return [];
    const participant = project.participants.find(person => person.role === message.senderId);
    const voiceId = participant?.voiceId ?? "";
    const settings = participant?.speech ?? project.audio.speech;
    return messageAudioHint(message.text, voiceId, elevenConnected) ? [] : [{ message, voiceId, index, settings }];
  });

  const credits = pending.reduce((sum, { message, voiceId }) => sum + voiceoverCredits(message.text, voiceId), 0);

  async function generateAudio() {
    if (progress || !pending.length) return;
    if (pending.some(({ voiceId }) => validVoice(voiceId))) showSpeechifyNotice();
    setBatchError("");
    const failures: string[] = [];
    for (const [i, { message, voiceId, index, settings }] of pending.entries()) {
      setGeneratingId(message.id);
      setProgress(`Generating ${i + 1} of ${pending.length}…`);
      try {
        const { assetId, durationSeconds } = await generateMessageAudio(message.text, voiceId, settings);
        update(current => attachMessageAudio(current, message.id, message.text, voiceId, { assetId, durationSeconds }, settings));
      } catch (cause) {
        failures.push(`Message ${index + 1}: ${cause instanceof Error ? cause.message : "Audio generation failed."}`);
      }
    }
    setBatchError(failures.join(" "));
    setGeneratingId(undefined);
    setProgress("");
  }

  function editMessage(id: string, change: Partial<Message>) {
    update((current) => ({
      ...current,
      messages: current.messages.map((message) => message.id === id ? { ...message, ...change, audio: change.text !== undefined || change.senderId !== undefined ? undefined : message.audio } : message),
    }));
  }

  function addMessage() {
    const id = crypto.randomUUID();
    update(current => {
      const lastSender = current.messages.at(-1)?.senderId;
      const sender = current.participants.find(person => person.role !== lastSender) ?? current.participants[0];
      return { ...current, messages: [...current.messages, { id, senderId: sender.role, text: "" }] };
    });
  }

  return (
    <div className="grid gap-4">
      <div role="region" aria-label="Conversation messages" className="max-h-[min(56dvh,36rem)] min-w-0 overflow-y-auto overscroll-contain p-1">
      {project.messages.length === 0 && (
        <div className="grid place-items-center gap-2 rounded-lg border border-dashed p-8 text-center">
          <MessageSquare className="size-5 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">No messages yet</p>
        </div>
      )}
      {project.messages.length > 0 && (
        <Sortable
          value={project.messages}
          getItemValue={(message) => message.id}
          onValueChange={(messages) => update((current) => ({ ...current, messages }))}
          className="grid gap-2"
        >
          {project.messages.map((message, index) => {
            const participant = project.participants.find(person => person.role === message.senderId);
            const voiceId = participant?.voiceId ?? "";
            const settings = participant?.speech ?? project.audio.speech;
            return (
              <SortableItem key={message.id} value={message.id}>
                <MessageComposer message={message} index={index} participants={project.participants} settings={settings}
                  batchBusy={generatingId === message.id}
                  defaultTrimMs={project.appearence.trimVoiceEndMs ?? defaultVoiceEndTrimMs}
                  onEdit={change => editMessage(message.id, change)}
                  onRemove={() => update(current => ({ ...current, messages: current.messages.filter(({ id }) => id !== message.id) }))}
                  onSaveAudio={reference => update(current => attachMessageAudio(current, message.id, message.text, voiceId, reference, settings))}
                />
              </SortableItem>
            );
          })}
        </Sortable>
      )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={addMessage}>
          <Plus aria-hidden="true" /> Add message
        </Button>
        <Button disabled={!!progress || !pending.length} onClick={() => void withPlan(generateAudio, credits)}>
          <AudioLines aria-hidden="true" /> {progress || "Generate Audio"}
        </Button>
        {credits > 0 && !progress && <span className="self-center text-sm text-muted-foreground">Uses {formatCredits(credits)}</span>}
      </div>
      {batchError && <p role="alert" className="text-sm text-destructive">{batchError}</p>}
    </div>
  );
}

function MessageTransitionPreview({ durationMs, easing }: { durationMs: number; easing: MessageEasing }) {
  const reveal = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cycleMs = 1400 + durationMs;
    const animation = reveal.current?.animate([
      { height: "0px", offset: 0 },
      { height: "0px", offset: 500 / cycleMs, easing: `cubic-bezier(${messageEasings[easing].points.join(",")})` },
      { height: "1.25rem", offset: (500 + durationMs) / cycleMs },
      { height: "1.25rem", offset: 1 },
    ], { duration: cycleMs, iterations: Infinity });
    return () => animation?.cancel();
  }, [durationMs, easing]);

  return (
    <div aria-hidden="true" className="h-24 rounded-md bg-accent p-3">
      <div className="overflow-hidden rounded-md bg-card">
        <div className="p-2">
          <div className="h-3 w-2/3 rounded-md bg-muted-foreground/60" />
        </div>
        <div ref={reveal} className="overflow-hidden">
          <div className="ml-auto mr-2 mb-2 h-3 w-1/2 rounded-md bg-primary" />
        </div>
      </div>
    </div>
  );
}

function AppearancePanel({ project, update }: EditorProps) {
  const selected = project.appearence.chatPosition ?? "top";
  const width = project.appearence.chatWidth ?? defaultChatWidth;
  const header = project.appearence.contactHeader ?? "first";
  return (
    <div className="grid max-w-md gap-6">
      <fieldset className="min-w-0">
        <legend className="mb-3 text-sm font-medium">Chat position</legend>
        <div className="grid grid-cols-3 gap-2">
          {(["top", "center", "bottom"] as const).map(position => (
            <Button key={position} variant="outline" aria-pressed={selected === position}
              className="h-auto sm:h-auto min-w-0 flex-col gap-2 rounded-xl py-3 aria-pressed:border-primary dark:aria-pressed:border-primary"
              onClick={() => update(current => ({ ...current, appearence: { ...current.appearence, chatPosition: position } }))}>
              <span aria-hidden="true" className="relative flex aspect-[9/16] w-full max-w-14 overflow-hidden rounded-md bg-accent px-1 py-2 ring-1 ring-border"
                style={{ alignItems: { top: "flex-start", center: "center", bottom: "flex-end" }[position] }}>
                <span className="absolute inset-x-0 bottom-0 h-1/4 -skew-y-12 bg-chart-2/20" />
                <span className="absolute -right-2 bottom-0 h-2/5 w-2/3 skew-y-12 bg-chart-2/35" />
                <span style={{ width: `${width}%` }} className="relative mx-auto flex flex-col gap-1 rounded bg-card p-1 shadow-sm">
                  <span className="h-1 w-2/3 rounded-sm bg-muted-foreground" />
                  <span className="h-1 w-1/2 self-end rounded-sm bg-primary" />
                </span>
              </span>
              {position === "center" ? "Centre" : position === "top" ? "Top" : "Bottom"}
            </Button>
          ))}
        </div>
      </fieldset>
      <fieldset className="min-w-0">
        <legend className="mb-3 text-sm font-medium">Contact header</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["first", "always"] as const).map(mode => (
            <Button key={mode} variant="outline" aria-pressed={header === mode}
              className="h-auto sm:h-auto min-w-0 flex-col gap-2 rounded-xl py-3 whitespace-normal aria-pressed:border-primary dark:aria-pressed:border-primary"
              onClick={() => update(current => ({ ...current, appearence: { ...current.appearence, contactHeader: mode } }))}>
              <span aria-hidden="true" className="grid w-full max-w-36 grid-cols-2 items-end gap-1.5">
                {[0, 1].map(group => (
                  <span key={group} className="flex h-14 min-w-0 flex-col overflow-hidden rounded-md bg-card ring-1 ring-border">
                    {(group === 0 || mode === "always") && (
                      <span className="flex items-center gap-1 bg-accent px-1.5 py-1">
                        <span className="size-2 shrink-0 rounded-full bg-muted-foreground" />
                        <span className="h-1 w-1/2 rounded-full bg-muted-foreground/60" />
                      </span>
                    )}
                    <span className="flex flex-col gap-1 p-1.5">
                      <span className="h-1 w-3/4 rounded-sm bg-muted-foreground" />
                      <span className="h-1 w-1/2 self-end rounded-sm bg-primary" />
                    </span>
                  </span>
                ))}
              </span>
              {mode === "first" ? "First group only" : "Every group"}
            </Button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-2">
        <div className="flex items-center justify-between text-sm font-medium">
          <span>Chat width</span><span className="tabular-nums text-muted-foreground">{width}%</span>
        </div>
        <Slider min={60} max={100} step={1} value={[width]} getAriaLabel={() => "Chat width"}
          getAriaValueText={(_, value) => `${value}%`} className="[&>div]:min-h-7"
          onValueChange={selection => {
            const chatWidth = typeof selection === "number" ? selection : selection[0];
            update(current => ({ ...current, appearence: { ...current.appearence, chatWidth } }));
          }} />
      </div>
      {([["borderRadius", "Container border radius", 0, 120, defaultChatBorderRadius], ["textSize", "Message text size", 24, 72, defaultMessageTextSize]] as const).map(([field, label, min, max, initial]) => {
        const value = project.appearence[field] ?? initial;
        return <div key={field} className="grid gap-2">
          <span className="text-sm font-medium">{label} ({value}px)</span>
          <Slider min={min} max={max} step={1} value={[value]} getAriaLabel={() => label} onValueChange={selection =>
            update(current => ({ ...current, appearence: { ...current.appearence, [field]: typeof selection === "number" ? selection : selection[0] } }))} />
        </div>;
      })}
      <div className="grid gap-2">
        <label htmlFor="message-font-weight" className="text-sm font-medium">Message font weight</label>
        <Select items={messageWeightOptions} value={project.appearence.textWeight ?? defaultMessageFontWeight} onValueChange={value => {
            const textWeight = Number(value);
            update(current => ({ ...current, appearence: { ...current.appearence, textWeight } }));
          }}>
          <SelectTrigger id="message-font-weight" className="w-full"><SelectValue /></SelectTrigger>
          <SelectPopup>{messageWeightOptions.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectPopup>
        </Select>
      </div>
    </div>
  );
}

function TimingPanel({ project, update }: EditorProps) {
  const trimEndMs = Math.min(maxVoiceEndTrimMs, project.appearence.trimVoiceEndMs ?? defaultVoiceEndTrimMs);
  const delayMs = project.appearence.messageDelayMs ?? 0;
  const transitionMs = project.appearence.messageTransitionMs ?? defaultMessageTransitionMs;
  const easing = project.appearence.messageEasing ?? defaultMessageEasing;
  return (
    <div className="grid max-w-md gap-4">
      <Card framed className="gap-3 py-3 text-sm bg-card">
        <CardContent className="px-3 py-0 grid gap-3">
          <div className="flex items-center justify-between gap-2 text-sm font-medium">
            <span>Message animation</span>
            <span className="tabular-nums text-muted-foreground">{transitionMs} ms</span>
          </div>
          <Slider min={0} max={maxMessageTransitionMs} step={100} value={[transitionMs]}
            getAriaLabel={() => "Message transition duration"}
            getAriaValueText={(_, value) => `${value} milliseconds`} className="[&>div]:min-h-7"
            onValueChange={selection => {
              const messageTransitionMs = typeof selection === "number" ? selection : selection[0];
              update(current => ({ ...current, appearence: { ...current.appearence, messageTransitionMs } }));
            }} />
          <div className="flex items-center justify-between gap-2 text-sm font-medium">
            <span>Delay between messages</span>
            <span className="tabular-nums text-muted-foreground">{delayMs / 1000} s</span>
          </div>
          <Slider min={0} max={maxMessageDelayMs} step={100} value={[delayMs]}
            getAriaLabel={() => "Delay between messages"} getAriaValueText={(_, value) => `${value / 1000} seconds`}
            className="[&>div]:min-h-7"
            onValueChange={selection => {
              const messageDelayMs = Array.isArray(selection) ? selection[0] : selection;
              update(current => ({ ...current, appearence: { ...current.appearence, messageDelayMs } }));
            }} />
          <fieldset className="min-w-0">
            <legend className="mb-2 text-sm font-medium">Animation curve</legend>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(messageEasings) as MessageEasing[]).map(value => {
                const { label, points: [x1, y1, x2, y2] } = messageEasings[value];
                return (
                  <Button key={value} variant="outline" aria-pressed={easing === value}
                    className="h-auto sm:h-auto flex-col gap-1.5 py-2 aria-pressed:border-primary dark:aria-pressed:border-primary"
                    onClick={() => update(current => ({ ...current, appearence: { ...current.appearence, messageEasing: value } }))}>
                    <svg aria-hidden="true" viewBox="0 0 56 40" className="size-12" fill="none">
                      <path d="M4 4V36H52" stroke="currentColor" className="text-muted-foreground/50" />
                      <path d={`M4 36 C${4 + 48 * x1} ${36 - 32 * y1} ${4 + 48 * x2} ${36 - 32 * y2} 52 4`}
                        stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                    {label}
                  </Button>
                );
              })}
            </div>
          </fieldset>
          <div className="max-w-48">
            <MessageTransitionPreview durationMs={transitionMs} easing={easing} />
          </div>
        </CardContent>
      </Card>
      <Card className="gap-3 py-3 text-sm bg-card">
        <CardContent className="px-3 py-0 grid gap-4">
          <div className="grid gap-2">
            <div className="flex items-center justify-between gap-2 text-sm font-medium">
              <span>Default voice end trim</span>
              <span className="tabular-nums text-muted-foreground">{trimEndMs ? `${trimEndMs} ms` : "Off"}</span>
            </div>
            <Slider min={0} max={maxVoiceEndTrimMs} step={50} value={[trimEndMs]}
              getAriaLabel={() => "Default voice end trim"}
              getAriaValueText={(_, value) => value ? `${value} milliseconds` : "Off"}
              onValueChange={value => update(current => ({
                ...current, appearence: { ...current.appearence, trimVoiceEndMs: Array.isArray(value) ? value[0] : value },
              }))} />
            <p className="text-xs leading-5 text-muted-foreground">Applied to every message unless it has its own trim setting.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/** The contact at the top of the chat. */
const contactOf = (project: VideoProject) => project.participants.find(person => person.role === "incomming");

function renameContact(project: VideoProject, displayName = "") {
  return displayName ? project.participants.map(person =>
    person.role === "incomming" ? { ...person, displayName } : person) as VideoProject["participants"] : project.participants;
}

const panels = {
  participants: ParticipantsPanel,
  conversation: ConversationPanel,
  appearance: AppearancePanel,
  timing: TimingPanel,
  audio: AudioPanel,
};

export function FakeTextEditor({ project, update, backgrounds, backgroundListFailed }: EditorProps & {
  backgrounds?: BackgroundClip[];
  backgroundListFailed?: boolean;
}) {
  const [activeItem, setActiveItem] = useState<EditorSection>("conversation");
  const elevenConnected = useElevenLabs(state => state.connected);
  const usesSpeechify = project.participants.some(participant => validVoice(participant.voiceId));
  const warnedAboutSpeechify = useRef(false);
  useEffect(() => {
    if (!usesSpeechify || warnedAboutSpeechify.current) return;
    warnedAboutSpeechify.current = true;
    showSpeechifyNotice(elevenConnected
        ? { label: "Choose voices", onClick: () => setActiveItem("participants") }
        : { label: "Audio settings", onClick: () => setActiveItem("audio") });
  }, [usesSpeechify, elevenConnected]);
  useEffect(() => {
    if (activeItem === "participants" || activeItem === "audio") void restoreElevenLabs();
  }, [activeItem]);
  const Panel = activeItem === "background" ? null : panels[activeItem];
  const backgroundUpload = useRef<HTMLInputElement>(null);
  const legacyClip = project.background.source === "minecraft" && backgrounds?.find((clip) => clip.name === "bg1.mp4");
  const background = legacyClip
    ? { ...legacyClip, source: "library" as const, crop: centeredBackgroundCrop }
    : project.background;
  const reel = useReel(project, "crop" in background ? background : null, project.background.source === "minecraft" && !backgrounds);
  const resetSettings = activeItem === "timing"
    ? { messageTransitionMs: undefined, messageDelayMs: undefined, messageEasing: undefined, trimVoiceEndMs: undefined }
    : activeItem === "appearance"
      ? { chatPosition: undefined, contactHeader: undefined, chatWidth: undefined, borderRadius: undefined, textSize: undefined, textWeight: undefined }
      : null;

  const contactName = contactOf(project)?.displayName.trim();

  function applyScript(script: GeneratedScripts["fake-text"]) {
    let previous: VideoProject | undefined;
    update(current => {
      previous = current;
      return {
        ...current,
        participants: renameContact(current, script.contactName),
        messages: script.messages.map(({ sender, text, boom }) => ({
          id: crypto.randomUUID(), senderId: sender === "me" ? "outgoing" : "incomming", text, vineBoom: boom || undefined,
        })),
      };
    });
    return () => update(current => previous ? {
      ...current, messages: previous.messages, participants: renameContact(current, contactOf(previous)?.displayName),
    } : current);
  }

  return (
    <EditorLayout
      name={project.name}
      onRename={(name) => update((current) => ({ ...current, name }))}
      sections={editorSections}
      activeItem={activeItem}
      onSelect={(id) => {
        const item = sidebarItems.find((item) => item.id === id);
        if (item) setActiveItem(item.id);
      }}
      heading={sidebarItems.find((item) => item.id === activeItem)!.label}
      description={Panel ? descriptions[activeItem] : undefined}
      sectionAction={activeItem === "conversation" ? (
        <GenerateScriptDialog template="fake-text" hasContent={project.messages.length > 0}
          contactName={contactName === "Participant 1" ? undefined : contactName} onGenerated={applyScript} />
      ) : resetSettings ? (
        <Button size="sm" variant="ghost" onClick={() => update(current => ({
          ...current, appearence: { ...current.appearence, ...resetSettings },
        }))}>
          <RotateCcw aria-hidden="true" /> Reset to defaults
        </Button>
      ) : !Panel && (
        <Button size="sm" variant="outline" onClick={() => backgroundUpload.current?.click()}>
          <Upload aria-hidden="true" /> Upload
        </Button>
      )}
      {...reel}
    >
      {Panel ? <Panel project={project} update={update} /> : (
        <BackgroundPanel
          background={background}
          clips={backgrounds}
          libraryUnavailable={backgroundListFailed}
          uploadInput={backgroundUpload}
          onChange={(background) => update((current) => ({ ...current, background }))}
        />
      )}
    </EditorLayout>
  );
}
