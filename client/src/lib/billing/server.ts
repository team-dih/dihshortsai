import { NextResponse } from "next/server";
import { WhopClient } from "@whop/sdk";
import type { CreditBalance, CreditEvent } from "@/lib/billing/types";
import { formatCredits, hasActivePlan } from "@/lib/pricing";

/** Server-only helpers for billing: Supabase (service access) and the Whop API client. */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;

export const billingConfigured = Boolean(
  supabaseUrl && publishableKey && secretKey && process.env.WHOP_API_KEY && process.env.WHOP_COMPANY_ID,
);

export type { CreditBalance, CreditEvent } from "@/lib/billing/types";

const noStore = { "Cache-Control": "no-store" };
export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: noStore });

let whop: WhopClient | undefined;
export function whopClient() {
  return whop ??= new WhopClient({ token: process.env.WHOP_API_KEY! });
}

/** The signed-in user, from the Supabase access token the page sends as a Bearer token. */
export async function requestUser(request: Request): Promise<{ id: string; email?: string } | null> {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token || !supabaseUrl || !publishableKey) return null;
  const response = await fetch(new URL("/auth/v1/user", supabaseUrl), {
    headers: { apikey: publishableKey, Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) return null;
  const user = await response.json() as { id?: string; email?: string };
  return user.id ? { id: user.id, email: user.email } : null;
}

function serviceHeaders(): Record<string, string> {
  // Legacy service_role keys are JWTs and go in Authorization too; new sb_secret_ keys only in apikey.
  return secretKey!.startsWith("eyJ")
    ? { apikey: secretKey!, Authorization: `Bearer ${secretKey}` }
    : { apikey: secretKey! };
}

async function supabaseRest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(new URL(`/rest/v1/${path}`, supabaseUrl), {
    ...init,
    headers: { ...serviceHeaders(), "Content-Type": "application/json", ...init?.headers },
    cache: "no-store",
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Supabase ${path} failed (${response.status}): ${text}`);
  return (text ? JSON.parse(text) : null) as T;
}

export const rpc = <T>(fn: string, args: Record<string, unknown>) =>
  supabaseRest<T>(`rpc/${fn}`, { method: "POST", body: JSON.stringify(args) });

export const getCredits = (userId: string) => rpc<CreditBalance>("get_credits", { p_user_id: userId });

const failure = (error: string, status: number) => ({ failure: json({ error }, status) });

/**
 * Checks, before any paid work, that the request comes from a signed-in user with an active plan
 * and enough credits. Nothing is spent yet: call chargeCredits once the work has succeeded.
 */
export async function authorizeCredits(request: Request, credits: number): Promise<{ userId: string; failure?: undefined } | { failure: Response }> {
  if (!billingConfigured) return failure("Billing isn’t set up on this server yet.", 503);
  try {
    const user = await requestUser(request);
    if (!user) return failure("Log in to use this feature.", 401);
    const { plan, planCredits, topupCredits } = await getCredits(user.id);
    if (!hasActivePlan(plan)) return failure("This feature needs an active plan.", 402);
    if (planCredits + topupCredits < credits) return failure(`You need ${formatCredits(credits)} for this. Buy more on the Billing page.`, 402);
    return { userId: user.id };
  } catch (cause) {
    console.error("Could not check credits", cause);
    return failure("Couldn’t check your credits. Try again.", 502);
  }
}

/** Spends credits. Returns the error response to send instead of the result when that fails. */
export async function chargeCredits(userId: string, credits: number, description: string): Promise<Response | undefined> {
  try {
    const paid = await rpc<boolean>("spend_credits", { p_user_id: userId, p_credits: credits, p_description: description });
    if (!paid) return failure(`You need ${formatCredits(credits)} for this. Buy more on the Billing page.`, 402).failure;
  } catch (cause) {
    console.error("Could not spend credits", cause);
    return failure("Couldn’t use your credits. Try again.", 502).failure;
  }
}

/** Usage description for voiceovers. Each message is its own charge, so the history groups them. */
export const voiceoverUsage = "Voiceover";
const groupWithinMs = 10 * 60_000;

/** The latest balance changes: plan payments, refills, top-ups and usage. */
export async function getCreditHistory(userId: string, limit = 50) {
  const rows = await supabaseRest<{ id: number; kind: CreditEvent["kind"]; credits: number; description: string; created_at: string }[]>(
    `credit_events?user_id=eq.${encodeURIComponent(userId)}&select=id,kind,credits,description,created_at&order=created_at.desc,id.desc&limit=${limit * 10}`,
  );
  const events: CreditEvent[] = [];
  let oldest = 0; // time of the oldest charge in the last group
  for (const { created_at, ...row } of rows) {
    const time = Date.parse(created_at);
    const last = events.at(-1);
    if (last && row.description === voiceoverUsage && last.description === voiceoverUsage && oldest - time < groupWithinMs) last.credits += row.credits;
    else if (events.length === limit) break;
    else events.push({ ...row, createdAt: created_at });
    oldest = time;
  }
  return events;
}

/** The Whop membership the user's current plan is billed through, if any. */
export async function currentMembership(userId: string) {
  const rows = await supabaseRest<{ whop_membership_id: string | null }[]>(
    `credit_accounts?user_id=eq.${encodeURIComponent(userId)}&select=whop_membership_id`,
  );
  return rows[0]?.whop_membership_id ?? undefined;
}

/** The account a Whop membership belongs to, for renewal payments that carry no metadata. */
export async function accountForMembership(membershipId: string) {
  const rows = await supabaseRest<{ user_id: string; plan: string; billing_period: string | null }[]>(
    `credit_accounts?whop_membership_id=eq.${encodeURIComponent(membershipId)}&select=user_id,plan,billing_period`,
  );
  return rows[0];
}
