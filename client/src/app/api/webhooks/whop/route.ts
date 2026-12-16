import { unwrapWebhook, WebhookVerificationError } from "@whop/sdk/helpers";
import { accountForMembership, json, rpc } from "@/lib/billing/server";
import { findPlan } from "@/lib/pricing";

type WhopEvent = {
  type?: string;
  action?: string;
  data?: {
    id?: string;
    membership_id?: string | null;
    metadata?: Record<string, unknown> | null;
    membership?: { id?: string } | null;
  };
};

/**
 * Whop webhook. Subscribe it to payment.succeeded and membership.deactivated.
 * Every paid period (first payment or renewal) refills the plan's monthly credits.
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

  if (type === "payment.succeeded" && data.id) {
    const metadata = data.metadata ?? {};
    // Renewals may arrive without our metadata: fall back to the account that owns the membership.
    const known = !metadata.user_id && membershipId ? await accountForMembership(membershipId) : undefined;
    const userId = metadata.user_id ?? known?.user_id;
    const choice = findPlan(metadata.plan ?? known?.plan, metadata.period ?? known?.billing_period);
    if (typeof userId !== "string" || !choice) {
      console.error("Whop payment with no Cliploom user or plan", data.id);
      return json({ ok: true, ignored: true });
    }
    await rpc("grant_plan", {
      p_payment_id: data.id,
      p_user_id: userId,
      p_plan: choice.plan.id,
      p_period: choice.period.id,
      p_months: choice.period.months,
      p_monthly_credits: choice.plan.creditsPerMonth,
      p_membership_id: membershipId ?? null,
    });
  }

  if (type === "membership.deactivated") {
    const id = data.id ?? membershipId;
    if (id) await rpc("end_plan", { p_membership_id: id });
  }

  return json({ ok: true });
}
