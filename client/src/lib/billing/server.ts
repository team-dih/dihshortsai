import { NextResponse } from "next/server";
import { WhopClient } from "@whop/sdk";

/** Server-only helpers for billing: Supabase (service access) and the Whop API client. */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;

export const billingConfigured = Boolean(
  supabaseUrl && publishableKey && secretKey && process.env.WHOP_API_KEY && process.env.WHOP_COMPANY_ID,
);

export type CreditBalance = {
  plan: string;
  period: string | null;
  monthlyCredits: number;
  planCredits: number;
  topupCredits: number;
};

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

/** The account a Whop membership belongs to, for renewal payments that carry no metadata. */
export async function accountForMembership(membershipId: string) {
  const rows = await supabaseRest<{ user_id: string; plan: string; billing_period: string | null }[]>(
    `credit_accounts?whop_membership_id=eq.${encodeURIComponent(membershipId)}&select=user_id,plan,billing_period`,
  );
  return rows[0];
}
