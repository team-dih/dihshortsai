import { authorizeCredits, billingConfigured, chargeCredits, getCredits, json, requestUser } from "@/lib/billing/server";
import { minuteCredits } from "@/lib/pricing";

/** The signed-in user's plan and credit balance. */
export async function GET(request: Request) {
  if (!billingConfigured) return json({ error: "Billing isn't set up on this server yet." }, 503);
  const user = await requestUser(request);
  if (!user) return json({ error: "Not signed in." }, 401);
  return json(await getCredits(user.id));
}

const deviceWork = { render: "Video export", captions: "Auto captions" } as const;
const maxSeconds = 4 * 60 * 60;

/** Charges for work the browser did itself (exports and captions), before the editor hands it over. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { action?: unknown; seconds?: unknown } | null;
  const { action, seconds } = body ?? {};
  if ((action !== "render" && action !== "captions") || typeof seconds !== "number" || !(seconds > 0 && seconds <= maxSeconds)) {
    return json({ error: "Invalid request." }, 400);
  }
  const credits = minuteCredits(action, seconds);
  const access = await authorizeCredits(request, credits);
  if (access.failure) return access.failure;
  const length = `${Math.floor(Math.ceil(seconds) / 60)}:${String(Math.ceil(seconds) % 60).padStart(2, "0")}`;
  return await chargeCredits(access.userId, credits, `${deviceWork[action]}, ${length}`) ?? json({ credits });
}
