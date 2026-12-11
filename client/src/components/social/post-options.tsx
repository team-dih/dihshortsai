"use client";

import type { ReactNode } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { InstagramDetails, Platform, TikTokCreator, TikTokDetails, TikTokPrivacy, YouTubeDetails } from "@/lib/social/platforms";
import { PlatformIcon } from "./platform-icon";

/** Settings that only one platform has, shown under the shared caption for each platform being posted to. */

function Group({ platform, title, children }: { platform: Platform; title: string; children: ReactNode }) {
  return <fieldset className="grid min-w-0 gap-3 border-t pt-4">
    <legend className="contents"><span className="flex items-center gap-2 text-sm font-medium"><PlatformIcon platform={platform} className="size-3.5" />{title}</span></legend>
    {children}
  </fieldset>;
}

function CheckRow({ id, label, hint, checked, disabled, onChange }: {
  id: string; label: string; hint?: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void;
}) {
  return <div className="flex items-start gap-2.5">
    <Checkbox id={id} className="mt-0.5" checked={checked} disabled={disabled} onCheckedChange={value => onChange(value === true)} />
    <Label htmlFor={id} className="grid gap-0.5 font-normal data-disabled:opacity-64" data-disabled={disabled ? "" : undefined}>
      <span>{label}</span>{hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </Label>
  </div>;
}

const youtubeVisibility = [
  { value: "public", label: "Public" },
  { value: "unlisted", label: "Unlisted" },
  { value: "private", label: "Private" },
];

export function YouTubeOptions({ value, onChange }: { value: YouTubeDetails; onChange: (value: YouTubeDetails) => void }) {
  return <Group platform="youtube" title="YouTube">
    <div className="grid gap-2">
      <div className="flex justify-between text-sm"><Label htmlFor="post-youtube-title">Title</Label>
        <span className="tabular-nums text-xs text-muted-foreground">{value.title.length} / 100</span></div>
      <Input id="post-youtube-title" value={value.title} maxLength={100} aria-invalid={!value.title.trim() || undefined}
        onChange={event => onChange({ ...value, title: event.target.value.replace(/[<>]/g, "") })} />
    </div>
    <div className="grid gap-2">
      <Label htmlFor="post-youtube-visibility">Visibility</Label>
      <Select items={youtubeVisibility} value={value.privacy} onValueChange={privacy => onChange({ ...value, privacy: privacy as YouTubeDetails["privacy"] })}>
        <SelectTrigger id="post-youtube-visibility"><SelectValue /></SelectTrigger>
        <SelectPopup>{youtubeVisibility.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectPopup>
      </Select>
    </div>
    <CheckRow id="post-youtube-kids" label="Made for kids" hint="Required by YouTube for content directed at children."
      checked={value.madeForKids} onChange={madeForKids => onChange({ ...value, madeForKids })} />
  </Group>;
}

export const tiktokPrivacyLabels: Record<TikTokPrivacy, string> = {
  PUBLIC_TO_EVERYONE: "Everyone",
  MUTUAL_FOLLOW_FRIENDS: "Friends",
  FOLLOWER_OF_CREATOR: "Followers",
  SELF_ONLY: "Only me",
};

export type TikTokDraft = Omit<TikTokDetails, "privacy"> & { privacy: TikTokPrivacy | null; disclose: boolean };

/** Follows TikTok's posting guidelines: no default audience, interactions off until chosen, commercial disclosure. */
export function TikTokOptions({ creator, value, onChange }: { creator: TikTokCreator; value: TikTokDraft; onChange: (value: TikTokDraft) => void }) {
  const privacyItems = creator.privacyOptions.map(option => ({ value: option, label: tiktokPrivacyLabels[option] ?? option }));
  const brandedPrivate = value.brandedContent && value.privacy === "SELF_ONLY";
  return <Group platform="tiktok" title={`TikTok · ${creator.nickname}`}>
    <div className="grid gap-2">
      <Label htmlFor="post-tiktok-privacy">Who can view this video</Label>
      <Select items={privacyItems} value={value.privacy} onValueChange={privacy => onChange({ ...value, privacy: privacy as TikTokPrivacy })}>
        <SelectTrigger id="post-tiktok-privacy" aria-invalid={brandedPrivate || undefined}><SelectValue placeholder="Choose who can view" /></SelectTrigger>
        <SelectPopup>{privacyItems.map(item => <SelectItem key={item.value} value={item.value}
          disabled={item.value === "SELF_ONLY" && value.brandedContent}>{item.label}</SelectItem>)}</SelectPopup>
      </Select>
      {brandedPrivate && <p className="text-xs text-destructive-foreground">Branded content can’t be private. Choose another audience.</p>}
    </div>
    <div className="grid gap-2">
      <span className="text-sm">Allow viewers to</span>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <CheckRow id="post-tiktok-comment" label="Comment" checked={value.allowComments && !creator.commentDisabled} disabled={creator.commentDisabled}
          onChange={allowComments => onChange({ ...value, allowComments })} />
        <CheckRow id="post-tiktok-duet" label="Duet" checked={value.allowDuet && !creator.duetDisabled} disabled={creator.duetDisabled}
          onChange={allowDuet => onChange({ ...value, allowDuet })} />
        <CheckRow id="post-tiktok-stitch" label="Stitch" checked={value.allowStitch && !creator.stitchDisabled} disabled={creator.stitchDisabled}
          onChange={allowStitch => onChange({ ...value, allowStitch })} />
      </div>
    </div>
    <div className="grid gap-3">
      <div className="flex items-start justify-between gap-4">
        <Label htmlFor="post-tiktok-disclose" className="grid gap-0.5 font-normal">
          <span>Disclose commercial content</span>
          <span className="text-xs text-muted-foreground">Turn on if this video promotes yourself, a brand, product or service.</span>
        </Label>
        <Switch id="post-tiktok-disclose" checked={value.disclose}
          onCheckedChange={disclose => onChange({ ...value, disclose, ...(!disclose && { yourBrand: false, brandedContent: false }) })} />
      </div>
      {value.disclose && <div className="grid gap-2.5 rounded-lg bg-muted/60 p-3">
        <CheckRow id="post-tiktok-own" label="Your brand" hint="You are promoting yourself or your own business. Labeled “Promotional content”."
          checked={value.yourBrand} onChange={yourBrand => onChange({ ...value, yourBrand })} />
        <CheckRow id="post-tiktok-branded" label="Branded content" hint="You are promoting another brand or a third party. Labeled “Paid partnership”."
          checked={value.brandedContent} onChange={brandedContent => onChange({ ...value, brandedContent })} />
        {!value.yourBrand && !value.brandedContent && <p className="text-xs text-muted-foreground">Choose whether it promotes yourself, a third party, or both.</p>}
      </div>}
    </div>
    <p className="text-xs text-muted-foreground">
      By posting, you agree to TikTok’s{value.brandedContent && <> <a className="underline underline-offset-2" href="https://www.tiktok.com/legal/page/global/bc-policy/en" target="_blank" rel="noreferrer">Branded Content Policy</a> and</>}{" "}
      <a className="underline underline-offset-2" href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en" target="_blank" rel="noreferrer">Music Usage Confirmation</a>.
    </p>
  </Group>;
}

export function InstagramOptions({ value, onChange }: { value: InstagramDetails; onChange: (value: InstagramDetails) => void }) {
  return <Group platform="instagram" title="Instagram">
    <div className="flex items-start justify-between gap-4">
      <Label htmlFor="post-instagram-feed" className="grid gap-0.5 font-normal">
        <span>Also show in your profile grid</span>
        <span className="text-xs text-muted-foreground">Off keeps it in the Reels tab only.</span>
      </Label>
      <Switch id="post-instagram-feed" checked={value.shareToFeed} onCheckedChange={shareToFeed => onChange({ shareToFeed })} />
    </div>
  </Group>;
}
