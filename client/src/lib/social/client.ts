"use client";

import { create } from "zustand";
import { type AccountsResponse, type Platform, type PublishDetails, type PublishResult, type TikTokCreator } from "./platforms";

/** Connected accounts as the browser sees them, kept in sync across tabs and the OAuth popup. */

type Accounts = { loaded: boolean; data?: AccountsResponse; connecting?: Platform; error?: string };
export const useSocialAccounts = create<Accounts>(() => ({ loaded: false }));

const headers = { "Content-Type": "application/json", "x-social": "1" };
let pending: Promise<void> | undefined;
let listening = false;

async function readError(response: Response, fallback: string) {
  const body = await response.json().catch(() => null);
  return typeof body?.error === "string" ? body.error : fallback;
}

export function loadSocialAccounts() {
  listen();
  pending ??= fetch("/api/social/accounts", { headers, cache: "no-store" }).then(async response => {
    if (!response.ok) throw new Error(await readError(response, "Could not load your connections."));
    useSocialAccounts.setState({ loaded: true, data: await response.json() as AccountsResponse, error: undefined });
  }).catch((error: Error) => {
    useSocialAccounts.setState({ loaded: true, error: error.message });
  }).finally(() => { pending = undefined; });
  return pending;
}

/** The OAuth popup reports back here; returning to the tab also refreshes, in case it was closed early. */
function listen() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  if ("BroadcastChannel" in window) {
    new BroadcastChannel("social-accounts").onmessage = ({ data }) => {
      if (data?.type !== "social-connection") return;
      useSocialAccounts.setState({ connecting: undefined, error: typeof data.error === "string" ? data.error : undefined });
      void loadSocialAccounts();
    };
  }
  window.addEventListener("focus", () => {
    if (!useSocialAccounts.getState().connecting) return;
    setTimeout(() => {
      useSocialAccounts.setState({ connecting: undefined });
      void loadSocialAccounts();
    }, 800);
  });
}

/** Opens the platform's sign-in in a popup so the page (and a rendered video) stays put; falls back to a redirect. */
export function connectSocial(platform: Platform) {
  listen();
  useSocialAccounts.setState({ connecting: platform, error: undefined });
  const width = 520, height = 720;
  const left = Math.max(0, window.screenX + (window.outerWidth - width) / 2);
  const top = Math.max(0, window.screenY + (window.outerHeight - height) / 2);
  const popup = window.open(`/api/social/${platform}/connect?mode=popup`, `connect-${platform}`,
    `popup,width=${width},height=${height},left=${left},top=${top}`);
  if (!popup) {
    // A full-page sign-in through the API route (it redirects to the platform), returning here afterwards.
    const signIn = new URL(`/api/social/${platform}/connect`, location.origin);
    signIn.searchParams.set("returnTo", location.pathname + location.search);
    window.location.href = signIn.href;
  }
}

export async function disconnectSocial(platform: Platform) {
  const response = await fetch("/api/social/accounts", { method: "POST", headers, body: JSON.stringify({ action: "disconnect", platform }) });
  if (!response.ok) throw new Error(await readError(response, "Could not disconnect. Try again."));
  await loadSocialAccounts();
}

export async function readTikTokCreator(signal?: AbortSignal): Promise<TikTokCreator> {
  const response = await fetch("/api/social/tiktok/creator", { headers, cache: "no-store", signal });
  if (!response.ok) {
    const message = await readError(response, "Could not read your TikTok posting options.");
    if (response.status === 401) void loadSocialAccounts();
    throw new Error(message);
  }
  return response.json();
}

export type PostProgress = { phase: "waiting" | "sending" | "processing" | "done" | "failed"; url?: string; error?: string };

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function call(path: string, body: unknown): Promise<PublishResult> {
  const response = await fetch(path, { method: "POST", headers, body: JSON.stringify(body) }).catch(() => undefined);
  if (!response) return { state: "failed", error: "Could not reach the server. Check your connection." };
  if (!response.ok) {
    const error = await readError(response, "Posting failed. Try again.");
    if (response.status === 401) void loadSocialAccounts();
    return { state: "failed", error };
  }
  return response.json();
}

/** Posts to one platform, following it until it is live or has failed. */
async function postTo(platform: Platform, video: { url: string; size: number }, details: PublishDetails, username: string | undefined,
  update: (progress: PostProgress) => void) {
  update({ phase: "sending" });
  let result = await call(`/api/social/${platform}/publish`, { video, details });
  // Instagram asks for gentle polling; TikTok is usually quicker.
  const interval = platform === "instagram" ? 8000 : 4000;
  const deadline = Date.now() + 10 * 60_000;
  while (result.state === "processing") {
    update({ phase: "processing" });
    if (Date.now() > deadline) {
      result = { state: "failed", error: "Still processing after 10 minutes. Check the app to see if it was posted." };
      break;
    }
    await wait(interval);
    const next = await call(`/api/social/${platform}/status`, { id: result.id, username });
    // A dropped status check is retried; the post itself is still going.
    if (next.state === "failed" && next.error.startsWith("Could not reach")) continue;
    result = next;
  }
  update(result.state === "done" ? { phase: "done", url: result.url } : { phase: "failed", error: result.state === "failed" ? result.error : undefined });
}

/**
 * Parks the video in temporary storage, posts it to every chosen platform at once, then removes it.
 * `onUpload` reports the upload percentage; `onUpdate` each platform's progress.
 */
export async function publishVideo({ blob, name, targets, details, tiktokUsername, onUpload, onUpdate }: {
  blob: Blob; name: string; targets: Platform[]; details: PublishDetails; tiktokUsername?: string;
  onUpload: (percent: number) => void; onUpdate: (platform: Platform, progress: PostProgress) => void;
}) {
  const { upload } = await import("@vercel/blob/client");
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "video";
  let url: string;
  try {
    const stored = await upload(`social/${slug}.mp4`, blob, {
      access: "public", handleUploadUrl: "/api/social/upload", headers: { "x-social": "1" }, contentType: "video/mp4",
      multipart: blob.size > 50 * 1024 * 1024, onUploadProgress: ({ percentage }) => onUpload(percentage),
    });
    url = stored.url;
  } catch (error) {
    const message = error instanceof Error && error.message ? error.message.replace(/^Vercel Blob: /, "") : "Could not upload the video.";
    for (const platform of targets) onUpdate(platform, { phase: "failed", error: message });
    return;
  }
  onUpload(100);
  const video = { url, size: blob.size };
  await Promise.all(targets.map(platform => postTo(platform, video, details, tiktokUsername, progress => onUpdate(platform, progress))
    .catch(() => onUpdate(platform, { phase: "failed", error: "Posting failed. Try again." }))));
  // Every platform has fetched or received the file by now.
  await fetch(`/api/social/upload?url=${encodeURIComponent(url)}`, { method: "DELETE", headers }).catch(() => undefined);
}

