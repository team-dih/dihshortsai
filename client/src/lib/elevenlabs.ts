import type { ElevenSettings } from "./speech-config";
import { create } from "zustand";

type Voice = { voice_id: string; name: string; description?: string; preview_url?: string; gender?: string };
type Subscription = {
  plan?: string;
  credits?: { total: number; used: number };
  resetAt?: number;
};
type Connection = {
  connected: boolean;
  keySuffix: string;
  voices: Voice[];
  subscription?: Subscription;
  refreshingSubscription?: boolean;
  restoring?: boolean;
};

let restoreRequest: AbortController | undefined;
let restorePending: Promise<void> | undefined;
let subscriptionRequest: AbortController | undefined;
const reuseForMs = 30_000;
let subscriptionCheckedAt = 0;
let disconnectedCheckedAt = 0;
export const useElevenLabs = create<Connection>(() => ({ connected: false, keySuffix: "", voices: [] }));
export const isElevenVoice = (id: string) => id.startsWith("eleven:");

function request(action: string, data: Record<string, unknown> = {}, signal?: AbortSignal) {
  return fetch("/api/elevenlabs", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-elevenlabs-session": "1" },
    body: JSON.stringify({ action, ...data }),
    cache: "no-store",
    signal,
  });
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

async function readSubscription(signal: AbortSignal): Promise<Subscription | undefined> {
  try {
    const response = await request("subscription", {}, signal);
    if (!response.ok) return undefined;
    const { tier, character_limit, character_count, next_character_count_reset_unix } = await response.json();
    const resetAt = isNonNegativeInteger(next_character_count_reset_unix) ? next_character_count_reset_unix * 1000 : 0;
    return {
      plan: typeof tier === "string" && tier.trim() ? tier.trim().replaceAll("_", " ") : undefined,
      credits: isNonNegativeInteger(character_limit) && isNonNegativeInteger(character_count)
        ? { total: character_limit, used: character_count }
        : undefined,
      resetAt: resetAt > 0 && Number.isFinite(new Date(resetAt).getTime()) ? resetAt : undefined,
    };
  } catch {
    // Subscription access is optional for restricted keys.
  }
}

export async function refreshElevenLabsSubscription(force = true) {
  if (!useElevenLabs.getState().connected) return;
  if (!force && (subscriptionRequest || Date.now() - subscriptionCheckedAt < reuseForMs)) return;
  subscriptionRequest?.abort();
  const controller = new AbortController();
  subscriptionRequest = controller;
  useElevenLabs.setState({ refreshingSubscription: true });
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]);
  subscriptionCheckedAt = Date.now();
  const subscription = await readSubscription(signal);
  if (subscriptionRequest !== controller) return;
  subscriptionRequest = undefined;
  useElevenLabs.setState({ subscription, refreshingSubscription: false });
}

function setConnection(connection: Pick<Connection, "keySuffix" | "voices">) {
  subscriptionRequest?.abort();
  subscriptionRequest = undefined;
  subscriptionCheckedAt = 0;
  disconnectedCheckedAt = 0;
  useElevenLabs.setState({ ...connection, subscription: undefined, refreshingSubscription: false, connected: true });
}

export function restoreElevenLabs() {
  if (useElevenLabs.getState().connected || Date.now() - disconnectedCheckedAt < reuseForMs) return;
  if (restorePending) return restorePending;
  const controller = new AbortController();
  restoreRequest = controller;
  restorePending = restoreConnection(controller);
  return restorePending;
}

async function restoreConnection(controller: AbortController) {
  useElevenLabs.setState({ restoring: true });
  try {
    const response = await request("restore", {}, AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]));
    if (response.status === 401) disconnectedCheckedAt = Date.now();
    if (!response.ok) return;
    const connection = await response.json();
    if (!controller.signal.aborted) setConnection(connection);
  } catch {
    // A new connection can still be made from Audio settings.
  } finally {
    if (restoreRequest === controller) {
      restoreRequest = undefined;
      restorePending = undefined;
      useElevenLabs.setState({ restoring: false });
    }
  }
}

export async function connectElevenLabs(key: string, signal: AbortSignal) {
  restoreRequest?.abort();
  const response = await request("connect", { key }, signal).catch(() => {
    throw new Error("Could not reach the ElevenLabs integration. Try again.");
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? "Could not connect to ElevenLabs.");
  if (!signal.aborted) setConnection(result);
}

export async function disconnectElevenLabs() {
  restoreRequest?.abort();
  const response = await request("disconnect");
  if (!response.ok) throw new Error("Could not disconnect ElevenLabs. Try again.");
  subscriptionRequest?.abort();
  subscriptionRequest = undefined;
  subscriptionCheckedAt = 0;
  disconnectedCheckedAt = Date.now();
  useElevenLabs.setState({ keySuffix: "", voices: [], subscription: undefined, refreshingSubscription: false, connected: false });
}

/** With `timestamps`, the response is JSON: `{ audio: base64, alignment: { characters, starts, ends } }`. */
export async function synthesizeElevenVoice(text: string, voiceId: string, settings?: ElevenSettings, timestamps = false) {
  const response = await request("speech", { text, voiceId: voiceId.slice(7), settings, timestamps }).catch(() => {
    throw new Error("Could not reach the ElevenLabs integration. Try again.");
  });
  if (response.ok || response.status === 402) subscriptionCheckedAt = 0;
  if (response.status === 401 && !useElevenLabs.getState().connected) {
    throw new Error("Connect your ElevenLabs key in Audio settings.");
  }
  return response;
}
