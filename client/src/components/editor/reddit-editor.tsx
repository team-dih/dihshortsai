"use client";

import { AudioLines, BookOpenText, Captions, FileText, Image as ImageIcon, PanelTop, RotateCcw, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { SidebarSection } from "@/components/app-sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { restoreElevenLabs } from "@/lib/elevenlabs";
import { estimateSpeechMs } from "@/lib/narration";
import { defaultCardStyle, newRedditSettings, redditCaptionBase, usernameInitial, type CaptionStart, type RedditCardStyle, type RedditPost, type RedditSettings } from "@/lib/reddit-story";
import { formatTimestamp } from "@/lib/captions";
import { reelFps } from "@/lib/reel-timeline";
import type { BackgroundClip, VideoProject } from "@/types/fake_text";
import { AvatarCropDialog } from "./avatar-crop-dialog";
import { BackgroundPanel } from "./background-panel";
import { CaptionStylePanel, ToggleRow } from "./captions-editor";
import { SettingSlider, SettingsCard } from "./choice-settings";
import { EditorLayout } from "./editor-layout";
import { RedditNarration } from "./reddit-narration";
import { useRedditReel } from "./use-reddit-reel";

export const redditSections = [
  { id: "script", label: "Script", items: [
    { id: "post", label: "Post", icon: FileText },
    { id: "story", label: "Story", icon: BookOpenText },
  ] },
  { id: "visuals", label: "Visuals", items: [
    { id: "background", label: "Background", icon: ImageIcon },
    { id: "card", label: "Post card", icon: PanelTop },
    { id: "captions", label: "Captions", icon: Captions },
  ] },
  { id: "sound", label: "Sound", items: [{ id: "narration", label: "Narration", icon: AudioLines }] },
] as const satisfies readonly SidebarSection[];

type Section = (typeof redditSections)[number]["items"][number]["id"];

const descriptions: Record<Section, string> = {
  post: "The post shown at the start. The narrator reads its title first.",
  story: "What the narrator tells after the post. Leave a blank line between paragraphs.",
  background: "Choose the gameplay that plays behind the story.",
  card: "Where the post sits on screen and how it looks.",
  captions: "Choose when captions appear and how they look.",
  narration: "Pick the narrator’s voice, then generate the voiceover.",
};

type EditorProps = {
  project: VideoProject;
  update: (change: (project: VideoProject) => VideoProject) => void;
  backgrounds?: BackgroundClip[];
  backgroundListFailed?: boolean;
};

type ChangeSettings = (update: (settings: RedditSettings) => RedditSettings) => void;

export function RedditEditor({ project, update, backgrounds, backgroundListFailed }: EditorProps) {
  const settings = project.reddit ?? newRedditSettings();
  const [active, setActive] = useState<Section>("post");
  const backgroundUpload = useRef<HTMLInputElement>(null);
  const background = "crop" in project.background ? project.background : null;
  const { timeline, ...reel } = useRedditReel(project.name, settings, background);
  useEffect(() => { void restoreElevenLabs(); }, []);

  const change: ChangeSettings = updateSettings => update(current => ({ ...current, reddit: updateSettings(current.reddit ?? newRedditSettings()) }));
  const items = redditSections.flatMap(section => [...section.items]);
  const sectionAction = active === "background"
    ? <Button size="sm" variant="outline" onClick={() => backgroundUpload.current?.click()}><Upload aria-hidden="true" /> Upload</Button>
    : active === "card" && settings.card
      ? <Button size="sm" variant="ghost" onClick={() => change(current => ({ ...current, card: undefined }))}><RotateCcw aria-hidden="true" /> Reset to defaults</Button>
      : active === "captions" && settings.captions.style
        ? <Button size="sm" variant="ghost" onClick={() => change(current => ({ ...current, captions: { ...current.captions, style: undefined } }))}>
          <RotateCcw aria-hidden="true" /> Reset to preset</Button>
        : undefined;

  return <EditorLayout name={project.name} onRename={name => update(current => ({ ...current, name }))}
    sections={redditSections} activeItem={active}
    onSelect={id => { const item = items.find(item => item.id === id); if (item) setActive(item.id); }}
    heading={items.find(item => item.id === active)!.label} description={descriptions[active]} sectionAction={sectionAction}
    {...reel}>
    {active === "post" && <PostPanel post={settings.post} change={change} />}
    {active === "story" && <StoryPanel settings={settings} change={change} durationSeconds={timeline.durationInFrames / reelFps} />}
    {active === "background" && <BackgroundPanel background={project.background} clips={backgrounds} libraryUnavailable={backgroundListFailed}
      uploadInput={backgroundUpload} onChange={background => update(current => ({ ...current, background }))} />}
    {active === "card" && <CardPanel settings={settings} change={change} />}
    {active === "captions" && <CaptionsPanel settings={settings} change={change} />}
    {active === "narration" && <RedditNarration settings={settings} change={change} />}
  </EditorLayout>;
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return <div className="grid min-w-0 gap-2">
    <Label htmlFor={id}>{label}</Label>
    {children}
    {hint && <p className="text-xs leading-5 text-muted-foreground">{hint}</p>}
  </div>;
}

const quickAwards = ["🏆", "🥇", "🥈", "🔥", "💎", "❤️", "😂", "🤯", "👀", "💀"];

function PostPanel({ post, change }: { post: RedditPost; change: ChangeSettings }) {
  const input = useRef<HTMLInputElement>(null);
  const [crop, setCrop] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState("");
  const set = (patch: Partial<RedditPost>) => change(current => ({ ...current, post: { ...current.post, ...patch } }));

  async function openPicture(file: File) {
    setError("");
    const url = URL.createObjectURL(file);
    try {
      const image = new window.Image();
      image.src = url;
      await image.decode();
      setCrop(image);
    } catch {
      setError("This picture could not be opened. Try a JPG or PNG.");
    } finally { URL.revokeObjectURL(url); }
  }

  return <>
    <SettingsCard title="Author">
      <div className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-[#ff4500] text-lg font-semibold text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {post.avatar ? <img src={post.avatar} alt="" className="size-full object-cover" /> : usernameInitial(post.username)}
        </span>
        <Input ref={input} hidden type="file" accept="image/*" aria-label="Upload profile picture" onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void openPicture(file);
        }} />
        <Button variant="outline" size="sm" onClick={() => input.current?.click()}>{post.avatar ? "Change picture" : "Upload picture"}</Button>
        {post.avatar && <Button variant="ghost" size="sm" onClick={() => set({ avatar: null })}>Remove</Button>}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="post-username" label="Username">
          <Input id="post-username" maxLength={40} value={post.username} onChange={event => set({ username: event.target.value })} />
        </Field>
        <div className="flex items-end justify-between gap-3 pb-2 sm:justify-start">
          <Label htmlFor="post-verified">Verified badge</Label>
          <Switch id="post-verified" checked={post.verified} onCheckedChange={verified => set({ verified })} />
        </div>
        <Field id="post-community" label="Community">
          <Input id="post-community" placeholder="r/AskReddit" maxLength={40} value={post.community} onChange={event => set({ community: event.target.value })} />
        </Field>
        <Field id="post-posted" label="Posted">
          <Input id="post-posted" placeholder="4h" maxLength={20} value={post.posted} onChange={event => set({ posted: event.target.value })} />
        </Field>
      </div>
      <p className="-mt-2 text-xs leading-5 text-muted-foreground">Leave Community and Posted empty to hide that line.</p>
    </SettingsCard>

    <SettingsCard title="Post">
      <Field id="post-title" label="Title" hint={`${post.title.length}/300`}>
        <Textarea id="post-title" rows={3} maxLength={300} value={post.title} onChange={event => set({ title: event.target.value })} />
      </Field>
      <Field id="post-awards" label="Awards" hint="Any emoji. Leave empty to hide the awards row.">
        <div className="flex gap-2">
          <Input id="post-awards" className="min-w-0 flex-1" maxLength={60} placeholder="🏆🔥💎" value={post.awards} onChange={event => set({ awards: event.target.value })} />
          {post.awards && <Button variant="ghost" size="sm" className="shrink-0 self-center" onClick={() => set({ awards: "" })}>Clear</Button>}
        </div>
        <div role="group" aria-label="Add an award" className="flex flex-wrap gap-1">
          {quickAwards.map(award => <Button key={award} variant="outline" size="icon-sm" aria-label={`Add ${award}`}
            onClick={() => set({ awards: post.awards + award })}>{award}</Button>)}
        </div>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="post-upvotes" label="Upvotes">
          <Input id="post-upvotes" maxLength={12} placeholder="24.8k" value={post.upvotes} onChange={event => set({ upvotes: event.target.value })} />
        </Field>
        <Field id="post-comments" label="Comments">
          <Input id="post-comments" maxLength={12} placeholder="3.1k" value={post.comments} onChange={event => set({ comments: event.target.value })} />
        </Field>
      </div>
    </SettingsCard>
    {crop && <AvatarCropDialog image={crop} onCancel={() => setCrop(null)} onSave={avatar => { set({ avatar }); setCrop(null); }} />}
  </>;
}

function StoryPanel({ settings, change, durationSeconds }: { settings: RedditSettings; change: ChangeSettings; durationSeconds: number }) {
  const words = settings.story.trim().split(/\s+/).filter(Boolean).length;
  const storySeconds = estimateSpeechMs(settings.story) / 1000;
  return <div className="grid gap-2">
    <Label htmlFor="story-text" className="sr-only">Story</Label>
    <Textarea id="story-text" className="min-h-80 [&_textarea]:min-h-80 [&_textarea]:leading-6" maxLength={20000}
      placeholder={"So this happened last week. My sister called me out of nowhere…\n\nLeave a blank line between paragraphs."}
      value={settings.story} onChange={event => change(current => ({ ...current, story: event.target.value }))} />
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
      <span>{words.toLocaleString()} {words === 1 ? "word" : "words"}{words > 0 && ` · about ${formatTimestamp(storySeconds * 1000).replace(/\.\d$/, "")} narrated`}</span>
      <span>Video length {formatTimestamp(durationSeconds * 1000).replace(/\.\d$/, "")}</span>
    </div>
    {durationSeconds > 180 && <p className="text-xs text-muted-foreground">Shorts and Reels allow up to 3 minutes; TikTok allows longer videos.</p>}
  </div>;
}

function Segments<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void;
}) {
  const id = `segments-${label.toLowerCase().replace(/\W+/g, "-")}`;
  return <div className="grid gap-2">
    <span id={id} className="text-sm font-medium">{label}</span>
    <SegmentedControl role="radiogroup" aria-labelledby={id}>
      {options.map(([option, text]) => <SegmentedControlItem key={option} role="radio" aria-checked={value === option}
        data-checked={value === option ? "" : undefined} onClick={() => onChange(option)}>{text}</SegmentedControlItem>)}
    </SegmentedControl>
  </div>;
}

const titleWeights = [{ value: 500, label: "Medium" }, { value: 600, label: "Semibold" }, { value: 700, label: "Bold" }, { value: 800, label: "Heavy" }];

function CardPanel({ settings, change }: { settings: RedditSettings; change: ChangeSettings }) {
  const card = { ...defaultCardStyle, ...settings.card };
  const set = (patch: Partial<RedditCardStyle>) => change(current => ({ ...current, card: { ...current.card, ...patch } }));
  const narrated = settings.narration.narrateTitle && settings.post.title.trim();
  return <>
    <SettingsCard title="Layout">
      <Segments label="Position" value={card.alignment} onChange={alignment => set({ alignment })}
        options={[["top", "Top"], ["center", "Center"], ["bottom", "Bottom"]]} />
      <SettingSlider label="Width" value={card.width} min={60} max={100} unit="%" onChange={width => set({ width })} />
      <ToggleRow id="card-keep" label="Keep the post on screen for the whole video" checked={card.keepOnScreen}
        onChange={keepOnScreen => set({ keepOnScreen })} />
      {!narrated && !card.keepOnScreen && <SettingSlider label="Time on screen" value={card.silentSeconds} min={1} max={10} step={0.5} unit=" s"
        onChange={silentSeconds => set({ silentSeconds })} />}
      {narrated && !card.keepOnScreen && <p className="-mt-2 text-xs leading-5 text-muted-foreground">The post leaves once the narrator has read the title.</p>}
    </SettingsCard>
    <SettingsCard title="Look">
      <Segments label="Theme" value={card.theme} onChange={theme => set({ theme })} options={[["light", "Light"], ["dark", "Dark"]]} />
      <SettingSlider label="Corner radius" value={card.radius} min={0} max={80} unit=" px" onChange={radius => set({ radius })} />
      <SettingSlider label="Title size" value={card.titleSize} min={36} max={96} unit=" px" onChange={titleSize => set({ titleSize })} />
      <div className="grid gap-2"><Label htmlFor="card-title-weight">Title weight</Label>
        <Select items={titleWeights} value={card.titleWeight} onValueChange={value => set({ titleWeight: Number(value) })}>
          <SelectTrigger id="card-title-weight" className="w-full sm:w-56"><SelectValue /></SelectTrigger>
          <SelectPopup>{titleWeights.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectPopup>
        </Select></div>
      <ToggleRow id="card-stats" label="Show votes and comments" checked={card.showStats} onChange={showStats => set({ showStats })} />
    </SettingsCard>
    <SettingsCard title="Animation">
      <Segments label="Entrance and exit" value={card.animation} onChange={animation => set({ animation })}
        options={[["pop", "Pop"], ["fade", "Fade"], ["none", "None"]]} />
    </SettingsCard>
  </>;
}

function CaptionsPanel({ settings, change }: { settings: RedditSettings; change: ChangeSettings }) {
  const captions = settings.captions;
  const card = { ...defaultCardStyle, ...settings.card };
  const set = (patch: Partial<RedditSettings["captions"]>) => change(current => ({ ...current, captions: { ...current.captions, ...patch } }));
  const overlaps = captions.enabled && card.alignment === "center" && (card.keepOnScreen || captions.start === "start");
  return <>
    <SettingsCard title="Captions">
      <ToggleRow id="captions-enabled" label="Show captions" checked={captions.enabled} onChange={enabled => set({ enabled })} />
      {captions.enabled && <>
        <Segments<CaptionStart> label="Start captions" value={captions.start} onChange={start => set({ start })}
          options={[["after-post", "After the post"], ["start", "From the start"]]} />
        <p className="-mt-2 text-xs leading-5 text-muted-foreground">
          {captions.start === "start" ? "The post title is captioned too, while the post is on screen." : "Captions begin with the story, once the post has left."}
        </p>
        {overlaps && <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm">
          <span className="text-muted-foreground">The centered post and the captions overlap.</span>
          <Button size="sm" variant="outline" onClick={() => change(current => ({ ...current, card: { ...current.card, alignment: "top" } }))}>Move post to top</Button>
        </div>}
      </>}
    </SettingsCard>
    {captions.enabled && <CaptionStylePanel settings={captions} base={redditCaptionBase}
      onChange={patch => change(current => ({ ...current, captions: { ...current.captions, ...patch } }))} />}
  </>;
}
