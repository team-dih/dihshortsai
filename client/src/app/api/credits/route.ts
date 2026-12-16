import { billingConfigured, getCredits, json, requestUser } from "@/lib/billing/server";

/** The signed-in user's plan and credit balance. */
export async function GET(request: Request) {
  if (!billingConfigured) return json({ error: "Billing isn't set up on this server yet." }, 503);
  const user = await requestUser(request);
  if (!user) return json({ error: "Not signed in." }, 401);
  return json(await getCredits(user.id));
}
