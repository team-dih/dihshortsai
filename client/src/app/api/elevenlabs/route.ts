import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { validElevenSettings, maxSpeechCharacters } from "@/lib/speech-config";

const cookieName = "elevenlabs_session";
const headers = { "Cache-Control": "no-store" };
const localSecret = randomBytes(32);

function sessionSecret() {
  const configured = process.env.ELEVENLABS_SESSION_SECRET;
  if (configured && /^[a-f0-9]{64}$/i.test(configured)) return Buffer.from(configured, "hex");
  return configured || process.env.VERCEL ? undefined : localSecret;
}

function seal(key: string, secret: Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", secret, iv);
  const encrypted = Buffer.concat([cipher.update(key, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
}

function unseal(value: string | undefined, secret: Buffer) {
  if (!value) return;
  try {
    const buffer = Buffer.from(value, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", secret, buffer.subarray(0, 12));
    decipher.setAuthTag(buffer.subarray(12, 28));
    return Buffer.concat([decipher.update(buffer.subarray(28)), decipher.final()]).toString("utf8");
  } catch {
    return;
  }
}

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { headers, status });
}

async function speechError(response: Response) {
  const body = await response.json().catch(() => null);
  // Use recognized codes without exposing the provider's raw response.
  const code = body?.detail?.code ?? body?.detail?.status;
  const status = response.status;
  if (code === "insufficient_credits" || code === "quota_exceeded") {
    return error("ElevenLabs has insufficient credits for this message. Check your account balance and the API key's credit limit.", status);
  }
  if (code === "voice_access_denied" || code === "voice_not_found") {
    return error("This ElevenLabs voice is unavailable to your account. Choose another voice in Participants.", status);
  }
  if (code === "subscription_required" || code === "feature_not_available" || code === "model_access_denied") {
    return error("Your ElevenLabs plan does not include the selected voice or speech model.", status);
  }
  if (status === 402) return error("ElevenLabs declined this request for a credits or billing reason. Check your account balance and the API key's credit limit.", status);
  if (status === 401) return error("ElevenLabs could not authenticate this key. Check or replace it in Audio settings.", status);
  if (status === 403) return error("ElevenLabs denied speech access. Check Text to Speech Access on the API key and access to the selected voice.", status);
  if (status === 429) return error("ElevenLabs is rate limiting requests. Try again in a moment.", status);
  return error(`ElevenLabs could not generate audio (HTTP ${status}).`, status);
}

function upstream(path: string, key: string, signal: AbortSignal, body?: string) {
  return fetch("https://api.elevenlabs.io" + path, {
    method: body ? "POST" : "GET",
    headers: { "xi-api-key": key, ...(body && { "Content-Type": "application/json" }) },
    cache: "no-store", redirect: "error", signal, body,
  });
}

async function voiceConnection(key: string, signal: AbortSignal) {
  const voices: { voice_id: string; name: string; description?: string; preview_url?: string; gender?: string }[] = [];
  const subscription = await upstream("/v1/user/subscription", key, signal);
  const tier = subscription.ok ? (await subscription.json())?.tier : undefined;
  // Keys without subscription read access use the free-plan selection.
  const voiceTypes = typeof tier === "string" && tier.trim() && tier.trim().toLowerCase() !== "free"
    ? [undefined]
    : ["default", "non-community"];
  const seen = new Set<string>();
  for (const voiceType of voiceTypes) {
    let token = "";
    do {
      const params = new URLSearchParams({ page_size: "100" });
      if (voiceType) params.set("voice_type", voiceType);
      if (token) params.set("next_page_token", token);
      const response = await upstream("/v2/voices?" + params, key, signal);
      if (response.status === 401 || response.status === 403) {
        return error("ElevenLabs denied access. Check that the key is valid and has Voices Read permission.", response.status);
      }
      if (response.status === 429) return error("ElevenLabs is rate limiting requests. Try again in a moment.", 429);
      if (!response.ok) return error("Could not load ElevenLabs voices. Try again.", 502);
      const page = await response.json();
      if (!Array.isArray(page?.voices)) return error("ElevenLabs returned an unreadable voice list. Try again.", 502);
      for (const voice of page.voices) {
        if (typeof voice?.voice_id !== "string" || typeof voice.name !== "string") continue;
        if (seen.has(voice.voice_id)) continue;
        seen.add(voice.voice_id);
        voices.push({ voice_id: voice.voice_id, name: voice.name,
          description: typeof voice.description === "string" ? voice.description.trim() : undefined,
          gender: typeof voice.labels?.gender === "string" ? voice.labels.gender.trim().toLowerCase() : undefined,
          preview_url: typeof voice.preview_url === "string" ? voice.preview_url : undefined });
      }
      token = page.has_more && typeof page.next_page_token === "string" ? page.next_page_token : "";
    } while (token);
  }
  return NextResponse.json({ keySuffix: key.length > 4 ? key.slice(-4) : "", voices }, { headers });
}

export async function POST(request: NextRequest) {
  // Require a same-origin request. Cross-origin forms cannot send this header.
  if (request.headers.get("x-elevenlabs-session") !== "1" || request.headers.get("sec-fetch-site") === "cross-site") {
    return error("Invalid request.", 403);
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return error("Invalid request.", 400);
  if (body.action === "disconnect") {
    const response = NextResponse.json({}, { headers });
    response.cookies.delete(cookieName);
    return response;
  }
  const secret = sessionSecret();
  if (!secret) return error("ElevenLabs session storage is unavailable. Configure ELEVENLABS_SESSION_SECRET on the server.", 503);
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(body.action === "speech" ? 60_000 : 10_000)]);
  try {
    if (body.action === "connect") {
      const key = body.key;
      if (typeof key !== "string" || !/^[!-~]{1,512}$/.test(key)) return error("Paste the full API key without spaces.", 400);
      const response = await voiceConnection(key, signal);
      if (response.ok) response.cookies.set(cookieName, seal(key, secret), {
        httpOnly: true, secure: request.nextUrl.protocol === "https:" || !!process.env.VERCEL, sameSite: "strict", path: "/",
      });
      return response;
    }
    const key = unseal(request.cookies.get(cookieName)?.value, secret);
    if (!key) return error("Connect your ElevenLabs key in Audio settings.", 401);
    if (body.action === "restore") return voiceConnection(key, signal);
    if (body.action === "subscription") {
      const response = await upstream("/v1/user/subscription", key, signal);
      if (!response.ok) return error("Subscription details unavailable.", response.status);
      const { tier, character_limit, character_count, next_character_count_reset_unix } = await response.json();
      return NextResponse.json({ tier, character_limit, character_count, next_character_count_reset_unix }, { headers });
    }
    if (body.action === "speech") {
      const { text, voiceId } = body;
      if (typeof text !== "string" || !text.trim() || Array.from(text).length > maxSpeechCharacters
        || typeof voiceId !== "string" || !/^[a-z0-9_-]{1,128}$/i.test(voiceId)) return error("Invalid speech request.", 400);
      if (body.settings !== undefined && !validElevenSettings(body.settings)) return error("Invalid ElevenLabs voice settings.", 400);
      // With timestamps, ElevenLabs answers with JSON: the audio as base64 plus when each character is spoken.
      const timed = body.timestamps === true;
      const response = await upstream(`/v1/text-to-speech/${voiceId}${timed ? "/with-timestamps" : ""}`, key, signal,
        JSON.stringify({ text, model_id: "eleven_multilingual_v2", voice_settings: body.settings }));
      if (!response.ok) return await speechError(response);
      if (!timed) return new Response(response.body, { headers: { ...headers, "Content-Type": "audio/mpeg" } });
      const result = await response.json().catch(() => null);
      const alignment = result?.alignment;
      if (typeof result?.audio_base64 !== "string" || !Array.isArray(alignment?.characters)
        || !Array.isArray(alignment.character_start_times_seconds) || !Array.isArray(alignment.character_end_times_seconds)) {
        return error("ElevenLabs returned unreadable timing data. Try again.", 502);
      }
      return NextResponse.json({
        audio: result.audio_base64,
        alignment: {
          characters: alignment.characters,
          starts: alignment.character_start_times_seconds,
          ends: alignment.character_end_times_seconds,
        },
      }, { headers });
    }
    return error("Invalid request.", 400);
  } catch {
    return error("Could not reach ElevenLabs. Try again.", 502);
  }
}
