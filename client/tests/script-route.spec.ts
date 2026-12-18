import { expect, test } from "@playwright/test";

type Call = { url: string; init?: RequestInit };

test("script route checks credits, cleans up scripts and only charges for usable ones", async () => {
  const env = {
    GROQ_API_KEY: "groq-key", NEXT_PUBLIC_SUPABASE_URL: "https://db.test", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "public",
    SUPABASE_SECRET_KEY: "sb_secret_x", WHOP_API_KEY: "whop", WHOP_COMPANY_ID: "biz_x",
  };
  const originalEnv = { ...process.env };
  const originalFetch = globalThis.fetch;
  Object.assign(process.env, env);
  // Billing reads its settings when it is first loaded.
  const { POST } = await import("../src/app/api/script/route");

  let calls: Call[] = [];
  let balance = { plan: "pro", planCredits: 3, topupCredits: 2 };
  let signedIn = true;
  let groq: () => Response = () => new Response(null, { status: 500 });
  let spend: () => Response = () => Response.json(true);
  globalThis.fetch = (async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.endsWith("/auth/v1/user")) return signedIn ? Response.json({ id: "user-1" }) : new Response(null, { status: 401 });
    if (url.endsWith("/rpc/get_credits")) return Response.json(balance);
    if (url.endsWith("/rpc/spend_credits")) return spend();
    if (url === "https://api.groq.com/openai/v1/chat/completions") return groq();
    throw new Error(`Unexpected request: ${url}`);
  }) as typeof fetch;
  const answer = (content: unknown) => () =>
    Response.json({ choices: [{ message: { content: typeof content === "string" ? content : JSON.stringify(content) } }] });
  const post = (change: Record<string, unknown> = {}) => {
    calls = [];
    return POST(new Request("http://localhost/api/script", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer token" },
      body: JSON.stringify({ template: "fake-text", idea: "", tone: "any", length: "short", ...change }),
    }));
  };
  const called = (part: string) => calls.filter(({ url }) => url.includes(part));

  try {
    for (const bad of [{ template: "auto-captions" }, { template: "toString" }, { idea: "a".repeat(501) }, { idea: 1 }, { tone: "x" }, { length: "x" }]) {
      expect((await post(bad)).status).toBe(400);
    }
    signedIn = false;
    expect((await post()).status).toBe(401);
    signedIn = true;
    balance = { plan: "none", planCredits: 0, topupCredits: 50 };
    expect((await post()).status).toBe(402);
    balance = { plan: "pro", planCredits: 2, topupCredits: 2 };
    expect((await post()).status).toBe(402);
    expect(called("groq")).toHaveLength(0);
    balance = { plan: "pro", planCredits: 3, topupCredits: 2 };

    // Failures, refusals and unusable answers cost nothing.
    for (const [reply, status] of [
      [() => new Response(null, { status: 429 }), 429],
      [() => new Response(null, { status: 500 }), 502],
      [answer("{ cut off"), 502],
      [answer({ refused: false, contactName: "Jake", messages: [] }), 502],
      [answer({ refused: true, contactName: "", messages: [] }), 422],
    ] as const) {
      groq = reply;
      expect((await post()).status).toBe(status);
      expect(called("spend_credits")).toHaveLength(0);
    }

    const message = (sender: string, text: string, boom = false) => ({ sender, text, boom });
    groq = answer({ refused: false, contactName: " Jake ", messages: [
      message("them", "did you  tell her", true), message("me", "tell who"), message("them", " "), message("them", "oh no", true), message("me", "jake", true),
    ] });
    const chat = await post({ idea: "wrong person", contactName: "Jake" });
    expect(chat.status).toBe(200);
    expect(await chat.json()).toEqual({ script: { contactName: "Jake", messages: [
      message("them", "did you tell her", true), message("me", "tell who"), message("them", "oh no", true), message("me", "jake"),
    ] } });
    const request = called("groq")[0]!;
    expect(new Headers(request.init?.headers).get("Authorization")).toBe("Bearer groq-key");
    const sent = JSON.parse(String(request.init?.body));
    expect(sent).toMatchObject({ model: "openai/gpt-oss-120b", response_format: { json_schema: { strict: true } } });
    expect(sent.messages[1].content).toContain("wrong person");
    expect(JSON.parse(String(called("spend_credits")[0]!.init?.body))).toEqual({ p_user_id: "user-1", p_credits: 5, p_description: "AI script, Fake Text" });

    const round = (percentA: number) => ({ optionA: { text: "Fly", emoji: "🪽🪽" }, optionB: { text: "b".repeat(80), emoji: "" }, percentA });
    groq = answer({ refused: false, rounds: [round(120), round(40), round(50), round(50)] });
    const { script: choices } = await (await post({ template: "would-you-rather" })).json();
    expect(choices.rounds).toHaveLength(3);
    expect(choices.rounds[0]).toEqual({ choices: [{ text: "Fly", symbol: "🪽" }, { text: "b".repeat(60), symbol: "🅱️" }], percent: 95 });

    groq = answer({ refused: false, title: "AITA?", community: "AskReddit", story: "One.\r\n\r\n\r\nTwo." });
    expect((await (await post({ template: "reddit-stories" })).json()).script).toEqual({ title: "AITA?", community: "", story: "One.\n\nTwo." });

    // Credits ran out while the script was being written: it isn't handed over.
    spend = () => Response.json(false);
    expect((await post({ template: "reddit-stories" })).status).toBe(402);
  } finally {
    globalThis.fetch = originalFetch;
    process.env = originalEnv;
  }
});
