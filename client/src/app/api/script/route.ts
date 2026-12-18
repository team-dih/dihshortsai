import { scriptCredits, scriptTemplates } from "@/lib/ai-script";
import { parseScriptRequest, readScript, scriptCompletion } from "@/lib/ai-script-prompts";
import { authorizeCredits, chargeCredits, json } from "@/lib/billing/server";

export const maxDuration = 60;

const error = (message: string, status: number) => json({ error: message }, status);

/** Writes a script for a template with GPT-OSS on Groq. Credits are only spent on a usable script. */
export async function POST(request: Request) {
  const key = process.env.GROQ_API_KEY;
  if (!key) return error("AI scripts aren’t set up on this server yet.", 503);
  const input = parseScriptRequest(await request.json().catch(() => null));
  if (!input) return error("Check your idea and options, then try again.", 400);

  const access = await authorizeCredits(request, scriptCredits);
  if (access.failure) return access.failure;

  let result: ReturnType<typeof readScript>;
  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(scriptCompletion(input)),
      cache: "no-store",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(45_000)]),
    });
    const data = await response.json().catch(() => null) as {
      choices?: { message?: { content?: string } }[]; error?: { message?: string };
    } | null;
    if (!response.ok) {
      console.error(`AI script: Groq returned ${response.status}`, data?.error?.message);
      return response.status === 429
        ? error("The script writer is busy. Wait a minute and try again.", 429)
        : error("The script writer is unavailable. Try again.", 502);
    }
    result = readScript(data?.choices?.[0]?.message?.content, input);
  } catch {
    return error("Couldn’t reach the script writer. Try again.", 502);
  }
  if (!result) return error("The script came back incomplete. Try again.", 502);
  if (result.refused) return error("That idea can’t be turned into a script. Try a different one.", 422);

  // The user closed the dialog: they never see this script, so don't charge for it.
  if (request.signal.aborted) return error("Cancelled.", 499);
  const unpaid = await chargeCredits(access.userId, scriptCredits, `AI script, ${scriptTemplates[input.template].name}`);
  if (unpaid) return unpaid;
  return json({ script: result.script });
}
