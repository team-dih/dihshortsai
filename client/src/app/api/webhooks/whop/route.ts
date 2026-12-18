import { unwrapWebhook, WebhookVerificationError } from "@whop/sdk/helpers";
import { accountForMembership, currentMembership, json, rpc, whopClient } from "@/lib/billing/server";
import { findPlan } from "@/lib/pricing";

type WhopEvent = {
  type?: string;
  action?: string;
  data?: {
    id?: string;
    billing_reason?: string | null;
    membership_id?: string | null;
    metadata?: Record<string, unknown> | null;
    membership?: { id?: string } | null;
  };
};

/**
 * Whop webhook. Subscribe it to payment.succeeded, membership.activated and membership.deactivated.
 * A new membership grants its plan once, keyed on the membership id, whichever of its activation
 * or first payment arrives first (a 100%-off checkout has no payment at all). Each renewal payment
 * refills the plan's monthly credits.
 */
export async function POST(request: Request) {
  let event: WhopEvent;
  try {
    event = unwrapWebhook<WhopEvent>(await request.text(), {
      headers: Object.fromEntries(request.headers),
      key: process.env.WHOP_WEBHOOK_SECRET,
    });
  } catch (error) {
    if (error instanceof WebhookVerificationError) return json({ error: "Invalid signature." }, 401);
    throw error;
  }

  const type = event.type ?? event.action;
  const data = event.data ?? {};
  const membershipId = data.membership_id ?? data.membership?.id ?? undefined;

  if (type === "payment.succeeded" && data.id && data.metadata?.kind === "topup") {
    const { user_id: userId, credits, amount } = data.metadata;
    if (typeof userId !== "string" || typeof credits !== "number" || typeof amount !== "number") {
      console.error("Whop top-up payment with no Cliploom user or credits", data.id);
      return json({ ok: true, ignored: true });
    }
    await rpc("grant_topup", { p_payment_id: data.id, p_user_id: userId, p_credits: credits, p_amount_usd: amount });
    return json({ ok: true });
  }

  const activated = type === "membership.activated" && !!data.id;
  if (activated || (type === "payment.succeeded" && data.id)) {
    const membership = activated ? data.id : membershipId;
    const firstPeriod = activated || data.billing_reason === "subscription_create";
    const grantKey = firstPeriod && membership ? `membership:${membership}` : data.id!;
    const metadata = data.metadata ?? {};
    // Renewals may arrive without our metadata: fall back to the account that owns the membership.
    const known = !metadata.user_id && membership ? await accountForMembership(membership) : undefined;
    const userId = metadata.user_id ?? known?.user_id;
    const choice = findPlan(metadata.plan ?? known?.plan, metadata.period ?? known?.billing_period);
    if (typeof userId !== "string" || !choice) {
      console.error("Whop event with no Cliploom user or plan", type, data.id);
      return json({ ok: true, ignored: true });
    }
    // A switch to another plan: stop the old subscription renewing. Its later deactivation no
    // longer matches the account's membership, so it doesn't end the new plan.
    const previous = await currentMembership(userId);
    if (previous && membership && previous !== membership) {
      await whopClient().memberships.cancel({ id: previous, cancel_at_period_end: true })
        .catch((error: unknown) => console.error("Couldn't cancel the previous Whop membership", previous, error));
    }
    await rpc("grant_plan", {
      p_payment_id: grantKey,
      p_user_id: userId,
      p_plan: choice.plan.id,
      p_period: choice.period.id,
      p_months: choice.period.months,
      p_monthly_credits: choice.plan.creditsPerMonth,
      p_membership_id: membership ?? null,
    });
  }

  if (type === "membership.deactivated") {
    const id = data.id ?? membershipId;
    if (id) await rpc("end_plan", { p_membership_id: id });
  }

  return json({ ok: true });
}
