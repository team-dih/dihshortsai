import { billingConfigured, getCredits, json, requestUser, whopClient } from "@/lib/billing/server";
import { findPlan } from "@/lib/pricing";

/**
 * Creates a Whop checkout session for the signed-in user. The session carries the user id in
 * its metadata, which Whop copies onto the payment, so the webhook knows whom to credit.
 */
export async function POST(request: Request) {
  if (!billingConfigured) return json({ error: "Billing isn't set up on this server yet." }, 503);
  const user = await requestUser(request);
  if (!user) return json({ error: "Log in to subscribe." }, 401);

  const body = await request.json().catch(() => null) as { plan?: unknown; period?: unknown } | null;
  const choice = findPlan(body?.plan, body?.period);
  const whopPlanId = choice?.plan.whopPlanIds[choice.period.id];
  if (!choice || !whopPlanId) return json({ error: "That plan isn't available." }, 400);

  const balance = await getCredits(user.id);
  if (balance.plan !== "free") {
    return json({ error: "You already have a plan. Changing plans isn't available yet." }, 409);
  }

  try {
    const session = await whopClient().checkoutConfigurations.create({
      account_id: process.env.WHOP_COMPANY_ID,
      variant_id: whopPlanId,
      metadata: { user_id: user.id, plan: choice.plan.id, period: choice.period.id },
    });
    return json({ sessionId: session.id });
  } catch (error) {
    console.error("Whop checkout session failed", error);
    return json({ error: "Couldn't start checkout. Try again." }, 502);
  }
}
