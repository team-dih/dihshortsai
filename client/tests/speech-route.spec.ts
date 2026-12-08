import { expect, test } from "@playwright/test";
import { POST } from "../src/app/api/speech/route";

test("speech route validates input, protects credentials and returns WAV bytes", async () => {
  const originalKey = process.env.SPEECHIFY_KEY;
  const originalFetch = globalThis.fetch;
  const calls: [string, RequestInit | undefined][] = [];
  let next: Response | undefined;
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    calls.push([url, init]);
    return next ?? Response.json({ audio_data: "UklGRg==" });
  }) as typeof fetch;
  const post = (text: string, voiceId = "kristy", settings?: unknown, headers: Record<string, string> = {}) =>
    POST(new Request("http://localhost/api/speech", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Sec-Fetch-Site": "same-origin", ...headers },
      body: JSON.stringify({ text, voiceId, settings }),
    }));
  try {
    delete process.env.SPEECHIFY_KEY;
    expect((await post("Hello")).status).toBe(503);
    process.env.SPEECHIFY_KEY = "test-token";
    expect((await post("Hello", "kristy", undefined, { "Sec-Fetch-Site": "cross-site" })).status).toBe(403);
    expect((await post("Hello", "kristy", undefined, { "Content-Type": "text/plain" })).status).toBe(403);
    for (const [text, voice] of [["", "carly"], ["test", "unknown"], ["a".repeat(2001), "dorian"]] as const) {
      expect((await post(text, voice)).status).toBe(400);
    }
    expect((await post("Hello", "carly", { rate: "unknown", pitch: "low", volume: "soft" })).status).toBe(400);
    expect(calls).toHaveLength(0);

    const response = await post("A & B <3");
    expect(await response.text()).toBe("RIFF");
    expect(response.headers.get("content-type")).toContain("audio/wav");
    const [url, init] = calls[0]!;
    expect(url).toBe("https://api.speechify.ai/v1/audio/speech");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer test-token");
    expect(JSON.parse(String(init?.body))).toMatchObject({ voice_id: "kristy", input: "<speak>A &amp; B &lt;3</speak>", output_format: "wav_48000" });

    await post("A & B", "carly", { rate: "fast", pitch: "low", volume: "soft" });
    expect(JSON.parse(String(calls[1]?.[1]?.body)).input).toBe(
      '<speak><prosody rate="fast" pitch="low" volume="soft">A &amp; B</prosody></speak>'
    );

    next = new Response(null, { status: 429 });
    expect((await post("Hello")).status).toBe(429);
    next = new Response(null, { status: 500 });
    expect((await post("Hello")).status).toBe(502);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.SPEECHIFY_KEY;
    else process.env.SPEECHIFY_KEY = originalKey;
  }
});
