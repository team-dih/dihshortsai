import { billingConfigured, getCredits, json, requestUser, whopClient } from "@/lib/billing/server";
import { findPlan, findTopUp, plans } from "@/lib/pricing";

/**
 * Creates a Whop checkout session for the signed-in user: either a plan subscription
 * (`{ plan, period }`) or a one-time credit top-up (`{ topup: dollars }`). The session carries the
 * user id in its metadata, which Whop copies onto the payment, so the webhook knows whom to credit.
 */
export async function POST(request: Request) {
  if (!billingConfigured) return json({ error: "Billing isn't set up on this server yet." }, 503);
  const user = await requestUser(request);
  if (!user) return json({ error: "Log in to continue." }, 401);

  const body = await request.json().catch(() => null) as { plan?: unknown; period?: unknown; topup?: unknown } | null;
  const balance = await getCredits(user.id);
  // Without a redirect_url Whop sends the buyer to its own receipt page after paying.
  const origin = process.env.APP_URL?.replace(/\/+$/, "") || new URL(request.url).origin;

  try {
    if (body?.topup !== undefined) {
      const amount = findTopUp(body.topup);
      if (!amount) return json({ error: "That amount isn't available." }, 400);
      const plan = plans.find((p) => p.id === balance.plan);
      if (!plan) return json({ error: "Subscribe to a plan before buying more credits." }, 409);
      const credits = amount * plan.topUpCreditsPerDollar;
      const session = await whopClient().checkoutConfigurations.create({
        account_id: process.env.WHOP_COMPANY_ID,
        variant: {
          billing_type: "one_time",
          initial_price: amount,
          currency: "usd",
          title: `${credits.toLocaleString("en-US")} Cliploom credits`,
          visibility: "hidden",
          ...(process.env.WHOP_TOPUP_PRODUCT_ID && { product_id: process.env.WHOP_TOPUP_PRODUCT_ID }),
        },
        metadata: { user_id: user.id, kind: "topup", credits, amount },
        redirect_url: `${origin}/billing`,
      });
      return json({ sessionId: session.id, credits });
    }

    const choice = findPlan(body?.plan, body?.period);
    const whopPlanId = choice?.plan.whopPlanIds[choice.period.id];
    if (!choice || !whopPlanId) return json({ error: "That plan isn't available." }, 400);
    if (balance.plan === choice.plan.id && balance.period === choice.period.id) {
      return json({ error: "You're already on this plan." }, 409);
    }
    // Switching plans: the webhook cancels the old subscription once the new one is paid.
    const session = await whopClient().checkoutConfigurations.create({
      account_id: process.env.WHOP_COMPANY_ID,
      variant_id: whopPlanId,
      metadata: { user_id: user.id, kind: "plan", plan: choice.plan.id, period: choice.period.id },
      redirect_url: `${origin}/dashboard`,
    });
    return json({ sessionId: session.id });
  } catch (error) {
    console.error("Whop checkout session failed", error);
    return json({ error: "Couldn't start checkout. Try again." }, 502);
  }
}
