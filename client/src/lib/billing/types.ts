/** Billing shapes shared by the API routes and the pages that call them. */

export type CreditBalance = {
  /** A plan id from pricing.ts, or "none" when there is no active subscription. */
  plan: string;
  period: string | null;
  monthlyCredits: number;
  planCredits: number;
  topupCredits: number;
  nextRefillAt: string | null;
  activeUntil: string | null;
};

export type CreditEvent = {
  id: number;
  kind: "plan" | "refill" | "topup" | "usage";
  /** Positive when credits were added, negative when spent. */
  credits: number;
  description: string;
  createdAt: string;
};
