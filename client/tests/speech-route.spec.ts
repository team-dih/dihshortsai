import { expect, test } from "@playwright/test";

test("speech route needs a plan and credits, validates input and returns WAV bytes", async () => {
  const originalEnv = { ...process.env };
  Object.assign(process.env, {
    NEXT_PUBLIC_SUPABASE_URL: "https://db.test", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public",
    SUPABASE_SECRET_KEY: "sb_secret_x", WHOP_API_KEY: "whop", WHOP_COMPANY_ID: "biz_x",
  });
  // Billing reads its settings when it is first loaded.
  const { POST } = await import("../src/app/api/speech/route");
  const { POST: pay } = await import("../src/app/api/credits/route");
  const originalFetch = globalThis.fetch;
  const calls: [string, RequestInit | undefined][] = [];
  let next: Response | undefined;
  let balance = { plan: "pro", planCredits: 100, topupCredits: 0 };
  let signedIn = true;
  let paid = true;
  const charges: unknown[] = [];
  globalThis.fetch = (async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/auth/v1/user")) return signedIn ? Response.json({ id: "user-1" }) : new Response(null, { status: 401 });
    if (url.endsWith("/rpc/get_credits")) return Response.json(balance);
    if (url.endsWith("/rpc/spend_credits")) {
      charges.push(JSON.parse(String(init?.body)));
      return Response.json(paid);
    }
    calls.push([url, init]);
    return next ?? Response.json({ audio_data: "UklGRg==" });
  }) as typeof fetch;
  const post = (text: string, voiceId = "kristy", settings?: unknown, headers: Record<string, string> = {}) =>
    POST(new Request("http://localhost/api/speech", {
      method: "POST",
      headers: { Authorization: "Bearer token", "Content-Type": "application/json", "Sec-Fetch-Site": "same-origin", ...headers },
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
    signedIn = false;
    expect((await post("Hello")).status).toBe(401);
    signedIn = true;
    balance = { plan: "none", planCredits: 0, topupCredits: 100 };
    expect((await post("Hello")).status).toBe(402);
    balance = { plan: "pro", planCredits: 20, topupCredits: 9 };
    expect((await post("a".repeat(1000))).status).toBe(402);
    expect(calls).toHaveLength(0);
    expect(charges).toHaveLength(0);

    const response = await post("A & B <3");
    expect(await response.text()).toBe("RIFF");
    expect(charges).toEqual([{ p_user_id: "user-1", p_credits: 1, p_description: "Voiceover" }]);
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
    charges.length = 0;
    expect((await post("Hello")).status).toBe(502);
    expect(charges).toHaveLength(0);
    next = undefined;
    balance = { plan: "pro", planCredits: 100, topupCredits: 0 };
    await post("a".repeat(1001));
    expect(charges).toMatchObject([{ p_credits: 31 }]);
    paid = false;
    expect((await post("Hello")).status).toBe(402);
    paid = true;

    // Exports and captions are made in the browser and paid for by length.
    charges.length = 0;
    const device = (body: unknown) => pay(new Request("http://localhost/api/credits", {
      method: "POST", headers: { Authorization: "Bearer token" }, body: JSON.stringify(body),
    }));
    for (const bad of [null, {}, { action: "voice", seconds: 5 }, { action: "render", seconds: 0 }, { action: "render", seconds: "60" }, { action: "render", seconds: 1e9 }]) {
      expect((await device(bad)).status).toBe(400);
    }
    expect((await device({ action: "render", seconds: 60 })).status).toBe(200);
    await device({ action: "captions", seconds: 90.5 });
    await device({ action: "render", seconds: 2 });
    expect(charges).toMatchObject([
      { p_credits: 10, p_description: "Video export, 1:00" }, { p_credits: 16, p_description: "Auto captions, 1:31" }, { p_credits: 1 },
    ]);
    signedIn = false;
    expect((await device({ action: "render", seconds: 60 })).status).toBe(401);
  } finally {
    globalThis.fetch = originalFetch;
    process.env = originalEnv;
  }
});
