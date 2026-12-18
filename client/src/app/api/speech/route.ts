import { authorizeCredits, chargeCredits, voiceoverUsage } from "@/lib/billing/server";
import { voiceCredits } from "@/lib/pricing";
import { maxSpeechCharacters, sameSpeechSettings, speechModel, validSpeechSettings, validVoice, defaultSpeechSettings } from "@/lib/speech-config";

// Speechify can take up to 90 seconds for long messages.
export const maxDuration = 120;

const headers = { "Cache-Control": "no-store" };

function error(message: string, status: number) {
  return Response.json({ error: message }, { headers, status });
}

/** Voices text with Speechify. Needs a plan; credits are only spent when audio comes back. */
export async function POST(request: Request) {
  // Reject cross-site requests and form posts.
  if (request.headers.get("sec-fetch-site") === "cross-site"
    || !request.headers.get("content-type")?.startsWith("application/json")) {
    return error("Invalid request.", 403);
  }
  const body = await request.json().catch(() => null);
  const { text, voiceId, settings = defaultSpeechSettings } = body && typeof body === "object" ? body : {};
  if (!validSpeechSettings(settings)) return error("Choose a supported speed, pitch and volume.", 400);
  if (!validVoice(voiceId) || typeof text !== "string" || !text.trim() || Array.from(text).length > maxSpeechCharacters) {
    return error("Choose a voice and enter a message of up to 2,000 characters.", 400);
  }
  const key = process.env.SPEECHIFY_KEY;
  if (!key) return error("Speechify is not configured on the server.", 503);
  const credits = voiceCredits(text);
  const access = await authorizeCredits(request, credits);
  if (access.failure) return access.failure;
  let audio: Buffer<ArrayBuffer>;
  try {
    const escaped = text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    const spoken = sameSpeechSettings(settings) ? escaped
      : `<prosody rate="${settings.rate}" pitch="${settings.pitch}" volume="${settings.volume}">${escaped}</prosody>`;
    const response = await fetch("https://api.speechify.ai/v1/audio/speech", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ input: `<speak>${spoken}</speak>`, voice_id: voiceId, model: speechModel, output_format: "wav_48000", language: "en-US" }),
      cache: "no-store",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(90_000)]),
    });
    if (!response.ok) {
      return response.status === 429
        ? error("Speechify's request limit was reached. Try again later.", 429)
        : error(`Speechify could not generate audio (HTTP ${response.status}).`, 502);
    }
    const data = await response.json() as { audio_data?: string };
    if (!data.audio_data) throw new Error("Missing audio");
    audio = Buffer.from(data.audio_data, "base64");
  } catch {
    return error("Could not get audio from Speechify. Try again.", 502);
  }
  // The editor stopped waiting, so it never gets this audio: don't charge for it.
  if (request.signal.aborted) return error("Cancelled.", 499);
  const unpaid = await chargeCredits(access.userId, credits, voiceoverUsage);
  return unpaid ?? new Response(audio, { headers: { ...headers, "Content-Type": "audio/wav" } });
}
