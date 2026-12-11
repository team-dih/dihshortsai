"use client";

import { CircleAlert, CircleCheck, Download, ExternalLink, LoaderCircle, Send } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { create } from "zustand";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { toastManager } from "@/components/ui/toast";
import { connectSocial, loadSocialAccounts, publishVideo, readTikTokCreator, useSocialAccounts, type PostProgress } from "@/lib/social/client";
import { platformInfo, platforms, type InstagramDetails, type Platform, type TikTokCreator, type YouTubeDetails } from "@/lib/social/platforms";
import { AccountChip } from "./account-chip";
import { PlatformIcon } from "./platform-icon";
import { InstagramOptions, TikTokOptions, YouTubeOptions, type TikTokDraft } from "./post-options";

/** After a render: preview, download, and post to every connected account in one step. */

type FinishedVideo = { blob: Blob; name: string; id: number };
const useFinishedVideo = create<{ video?: FinishedVideo; open: boolean; posting: boolean }>(() => ({ open: false, posting: false }));

export function showFinishedVideo(blob: Blob, name: string) {
  useFinishedVideo.setState({ video: { blob, name, id: Date.now() }, open: true, posting: false });
}

export function VideoReadyDialog() {
  const { video, open, posting } = useFinishedVideo();
  return <Dialog open={open}
    onOpenChange={next => { if (!next && posting) return; useFinishedVideo.setState({ open: next }); }}
    onOpenChangeComplete={next => { if (!next) useFinishedVideo.setState({ video: undefined }); }}>
    {video && <DialogPopup className="sm:max-w-3xl" showCloseButton={!posting}>
      <VideoReady key={video.id} video={video} />
    </DialogPopup>}
  </Dialog>;
}

/** Remembered between posts, apart from TikTok's audience, which TikTok requires the creator to choose each time. */
type Preferences = { targets?: Platform[]; youtube?: Pick<YouTubeDetails, "privacy" | "madeForKids">; instagram?: InstagramDetails };
const preferencesKey = "social-post-preferences";
function readPreferences(): Preferences {
  try { return JSON.parse(localStorage.getItem(preferencesKey) ?? "{}"); } catch { return {}; }
}

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;
const fileName = (name: string) => (name.trim() || "Video").replace(/[\\/:*?"<>|]+/g, " ") + ".mp4";

type Run = { upload: number; progress: Partial<Record<Platform, PostProgress>>; finished: boolean };

function VideoReady({ video }: { video: FinishedVideo }) {
  const { data, connecting, error: connectError } = useSocialAccounts();
  const url = useMemo(() => URL.createObjectURL(video.blob), [video.blob]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  useEffect(() => { void loadSocialAccounts(); }, []);
  useEffect(() => {
    if (connectError) toastManager.add({ type: "error", title: "Could not connect", description: connectError });
  }, [connectError]);

  const [preferences] = useState(readPreferences);
  const [chosen, setChosen] = useState<Platform[] | null>(null);
  const [caption, setCaption] = useState("");
  const [youtube, setYouTube] = useState<YouTubeDetails>({ title: video.name.trim().slice(0, 100), privacy: "public", madeForKids: false, ...preferences.youtube });
  const [instagram, setInstagram] = useState<InstagramDetails>({ shareToFeed: true, ...preferences.instagram });
  const [tiktok, setTikTok] = useState<TikTokDraft>({ privacy: null, allowComments: false, allowDuet: false, allowStitch: false, disclose: false, yourBrand: false, brandedContent: false });
  const [creator, setCreator] = useState<{ value?: TikTokCreator; error?: string }>();
  const [duration, setDuration] = useState<number>();
  const [run, setRun] = useState<Run>();

  const connected = platforms.filter(platform => data?.[platform].account);
  // Until the person changes the selection, post to every connected account they used last time (or all of them).
  const targets = (chosen ?? connected.filter(platform => !preferences.targets || preferences.targets.includes(platform)))
    .filter(platform => connected.includes(platform));
  const tiktokConnected = connected.includes("tiktok");

  useEffect(() => {
    if (!tiktokConnected) return;
    const controller = new AbortController();
    readTikTokCreator(controller.signal).then(value => setCreator({ value }),
      (error: Error) => { if (!controller.signal.aborted) setCreator({ error: error.message }); });
    return () => controller.abort();
  }, [tiktokConnected]);

  const problems: Partial<Record<Platform, string>> = {};
  for (const platform of targets) {
    const info = platformInfo[platform];
    const max = platform === "tiktok" ? creator?.value?.maxSeconds ?? info.maxSeconds : info.maxSeconds;
    if (duration !== undefined && platform !== "youtube" && duration > max) problems[platform] = `${info.name} accepts videos up to ${formatTime(max)}.`;
    else if (duration !== undefined && info.minSeconds && duration < info.minSeconds) problems[platform] = `${info.name} needs at least ${info.minSeconds} seconds.`;
    else if (platform === "youtube" && !youtube.title.trim()) problems[platform] = "Add a title.";
    else if (platform === "tiktok") {
      if (creator?.error) problems[platform] = creator.error;
      else if (!creator?.value) problems[platform] = "Loading TikTok options…";
      else if (!tiktok.privacy) problems[platform] = "Choose who can view it.";
      else if (tiktok.disclose && !tiktok.yourBrand && !tiktok.brandedContent) problems[platform] = "Choose what the video promotes.";
      else if (tiktok.brandedContent && tiktok.privacy === "SELF_ONLY") problems[platform] = "Branded content can’t be private.";
    }
  }
  const captionLimit = Math.min(...targets.map(platform => platformInfo[platform].captionLimit), 5000);
  const captionTooLong = caption.length > captionLimit;
  const canPost = targets.length > 0 && !captionTooLong && Object.keys(problems).length === 0;
  const posting = Boolean(run && !run.finished);

  useEffect(() => {
    useFinishedVideo.setState({ posting });
    if (!posting) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [posting]);

  function toggle(platform: Platform, on: boolean) {
    setChosen(on ? [...new Set([...targets, platform])] : targets.filter(item => item !== platform));
  }

  async function post(only = targets) {
    localStorage.setItem(preferencesKey, JSON.stringify({
      targets, youtube: { privacy: youtube.privacy, madeForKids: youtube.madeForKids }, instagram,
    } satisfies Preferences));
    const progress = Object.fromEntries(only.map(platform => [platform, { phase: "waiting" } as PostProgress]));
    setRun(current => ({ upload: 0, finished: false, progress: { ...current?.progress, ...progress } }));
    await publishVideo({
      blob: video.blob, name: video.name, targets: only, tiktokUsername: creator?.value?.username,
      details: {
        caption, youtube, instagram,
        tiktok: tiktok.privacy ? {
          privacy: tiktok.privacy, yourBrand: tiktok.disclose && tiktok.yourBrand, brandedContent: tiktok.disclose && tiktok.brandedContent,
          allowComments: tiktok.allowComments && !creator?.value?.commentDisabled,
          allowDuet: tiktok.allowDuet && !creator?.value?.duetDisabled,
          allowStitch: tiktok.allowStitch && !creator?.value?.stitchDisabled,
        } : undefined,
      },
      onUpload: upload => setRun(current => current && { ...current, upload }),
      onUpdate: (platform, update) => setRun(current => current && { ...current, progress: { ...current.progress, [platform]: update } }),
    });
    setRun(current => current && { ...current, finished: true });
  }

  const failed = run ? platforms.filter(platform => run.progress[platform]?.phase === "failed") : [];

  return <>
    <DialogHeader>
      <DialogTitle>{run ? (posting ? "Posting your video" : failed.length ? "Posted with problems" : "Posted") : "Your video is ready"}</DialogTitle>
      <DialogDescription>{run
        ? posting ? "Keep this tab open until every platform has the video." : "Uploads can take a few minutes to appear on each platform."
        : "Download it, or post it to your accounts in one go."}</DialogDescription>
    </DialogHeader>
    <DialogPanel>
      <div className="grid gap-6 sm:grid-cols-[11rem_minmax(0,1fr)]">
        <div className="mx-auto grid w-32 content-start gap-2 sm:w-full">
          <video src={url} controls playsInline preload="metadata" aria-label="Rendered video"
            onLoadedMetadata={event => setDuration(event.currentTarget.duration)}
            className="aspect-[9/16] w-full rounded-xl border bg-black object-contain" />
          <p className="text-center text-xs tabular-nums text-muted-foreground">
            1080 × 1920{duration !== undefined && ` · ${formatTime(duration)}`} · {(video.blob.size / 1024 / 1024).toFixed(1)} MB
          </p>
        </div>
        {run ? <PostingStatus run={run} /> : <div className="grid min-w-0 content-start gap-5">
          <div className="grid gap-2">
            <span className="text-sm font-medium" id="post-targets">Post to</span>
            <ul aria-labelledby="post-targets" className="divide-y rounded-lg border">
              {platforms.map(platform => {
                const entry = data?.[platform];
                const selected = targets.includes(platform);
                return <li key={platform} className="flex min-h-12 items-center gap-3 px-3 py-2">
                  {entry?.account
                    ? <Checkbox id={`post-to-${platform}`} checked={selected} onCheckedChange={on => toggle(platform, on === true)} />
                    : <span aria-hidden="true" className="size-4" />}
                  <Label htmlFor={entry?.account ? `post-to-${platform}` : undefined} className="flex min-w-0 flex-1 items-center gap-2.5 font-normal">
                    <PlatformIcon platform={platform} className="size-4.5" />
                    <span className="font-medium">{platformInfo[platform].name}</span>
                  </Label>
                  {!data ? <Skeleton className="h-6 w-24" />
                    : entry?.account ? <AccountChip account={entry.account} className="max-w-[45%] justify-end" />
                    : entry?.available ? <Button variant="outline" size="xs" disabled={connecting === platform} onClick={() => connectSocial(platform)}>
                      {connecting === platform ? "Waiting…" : "Connect"}
                    </Button>
                    : <span className="text-xs text-muted-foreground">Not set up</span>}
                </li>;
              })}
            </ul>
            {targets.map(platform => problems[platform] && <p key={platform} className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <PlatformIcon platform={platform} className="size-3" />{problems[platform]}
            </p>)}
          </div>
          {targets.length > 0 && <>
            <div className="grid gap-2">
              <div className="flex justify-between text-sm"><Label htmlFor="post-caption">Caption</Label>
                <span className={`tabular-nums text-xs ${captionTooLong ? "text-destructive-foreground" : "text-muted-foreground"}`}>
                  {caption.length.toLocaleString()} / {captionLimit.toLocaleString()}</span></div>
              <Textarea id="post-caption" rows={3} value={caption} aria-invalid={captionTooLong || undefined}
                placeholder="Say something about it. #hashtags work everywhere." onChange={event => setCaption(event.target.value)} />
              {targets.includes("youtube") && <p className="text-xs text-muted-foreground">Used as the description on YouTube.</p>}
            </div>
            {targets.includes("youtube") && <YouTubeOptions value={youtube} onChange={setYouTube} />}
            {targets.includes("tiktok") && creator?.value && <TikTokOptions creator={creator.value} value={tiktok} onChange={setTikTok} />}
            {targets.includes("instagram") && <InstagramOptions value={instagram} onChange={setInstagram} />}
          </>}
        </div>}
      </div>
    </DialogPanel>
    <DialogFooter>
      {run ? <>
        {!posting && failed.length > 0 && <Button variant="outline" onClick={() => void post(failed)}>Retry {failed.length === 1 ? platformInfo[failed[0]].name : "failed"}</Button>}
        <Button disabled={posting} onClick={() => useFinishedVideo.setState({ open: false })}>
          {posting ? <><LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />Posting…</> : "Done"}
        </Button>
      </> : <>
        <Button variant={targets.length ? "outline" : "default"} render={<a href={url} download={fileName(video.name)} />}>
          <Download aria-hidden="true" />Download MP4
        </Button>
        {targets.length > 0 && <Button disabled={!canPost} onClick={() => void post()}>
          <Send aria-hidden="true" />Post to {targets.length === 1 ? platformInfo[targets[0]].name : `${targets.length} platforms`}
        </Button>}
      </>}
    </DialogFooter>
  </>;
}

const phaseText: Record<PostProgress["phase"], (platform: Platform) => string> = {
  waiting: () => "Waiting for the upload…",
  sending: platform => platform === "youtube" ? "Uploading to YouTube…" : `Sending to ${platformInfo[platform].name}…`,
  processing: platform => `${platformInfo[platform].name} is processing the video…`,
  done: platform => platform === "tiktok" ? "Posted. It can take a few minutes to show on your profile." : "Posted",
  failed: () => "Failed",
};

function PostingStatus({ run }: { run: Run }) {
  const entries = platforms.flatMap(platform => run.progress[platform] ? [[platform, run.progress[platform]] as const] : []);
  const uploading = entries.some(([, progress]) => progress.phase === "waiting");
  return <div className="grid min-w-0 content-start gap-4" aria-live="polite">
    {uploading && <div className="grid gap-2">
      <div className="flex justify-between text-sm"><span>Uploading video</span><span className="tabular-nums text-muted-foreground">{Math.round(run.upload)}%</span></div>
      <Progress value={Math.round(run.upload)} aria-label="Upload progress" />
    </div>}
    <ul className="divide-y rounded-lg border">
      {entries.map(([platform, progress]) => <li key={platform} className="flex items-start gap-3 px-3 py-3">
        <PlatformIcon platform={platform} className="mt-0.5 size-4.5" />
        <div className="grid min-w-0 flex-1 gap-0.5">
          <span className="text-sm font-medium">{platformInfo[platform].name}</span>
          <span className={`text-xs ${progress.phase === "failed" ? "text-destructive-foreground" : "text-muted-foreground"}`}>
            {progress.phase === "failed" ? progress.error ?? "Posting failed." : phaseText[progress.phase](platform)}
          </span>
        </div>
        {progress.phase === "done" ? progress.url
          ? <Button variant="outline" size="xs" render={<a href={progress.url} target="_blank" rel="noreferrer" />}>View<ExternalLink aria-hidden="true" /></Button>
          : <CircleCheck aria-label="Posted" className="size-4 text-success-foreground" />
          : progress.phase === "failed" ? <CircleAlert aria-label="Failed" className="size-4 text-destructive-foreground" />
          : <LoaderCircle aria-label="In progress" className="size-4 text-muted-foreground motion-safe:animate-spin" />}
      </li>)}
    </ul>
  </div>;
}
