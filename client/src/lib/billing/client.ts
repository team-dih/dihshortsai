"use client";

import { useEffect } from "react";
import { create } from "zustand";

import type { CreditBalance } from "@/lib/billing/types";
import { hasActivePlan } from "@/lib/pricing";
import { authConfigured, authFetch, getAuthClient } from "@/lib/supabase-auth";

export type BillingState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "error"; message: string }
  | { status: "ready"; balance: CreditBalance };

type BillingStore = { state: BillingState; refresh: () => Promise<void> };

let watching = false;
let latest = 0;

async function loadBalance(): Promise<BillingState> {
  const { data } = await getAuthClient().getSession();
  if (!data.session) return { status: "signed-out" };
  const response = await authFetch("/api/credits");
  const body = await response.json().catch(() => ({})) as CreditBalance & { error?: string };
  if (response.status === 401) return { status: "signed-out" };
  if (!response.ok) return { status: "error", message: body.error ?? "Couldn’t load your plan." };
  return { status: "ready", balance: body };
}

/** The signed-in user's plan and credits, shared by every component that needs them. */
export const useBillingStore = create<BillingStore>()((set, get) => ({
  state: authConfigured ? { status: "loading" } : { status: "error", message: "Accounts aren’t set up on this server yet." },
  async refresh() {
    if (!authConfigured) return;
    const request = ++latest;
    const next = await loadBalance().catch((): BillingState => ({ status: "error", message: "Couldn’t load your plan." }));
    if (request !== latest) return; // a newer refresh (after sign-in or sign-out) wins
    // A failed refresh keeps a balance we already have.
    if (next.status === "error" && get().state.status === "ready") return;
    set({ state: next });
  },
}));

/** Loads the balance once and keeps it in step with sign-in and sign-out. */
export function useBilling() {
  const store = useBillingStore();
  useEffect(() => {
    if (!authConfigured || watching) return;
    watching = true;
    getAuthClient().onAuthStateChange((event) => {
      if (event === "TOKEN_REFRESHED") return;
      // Calling auth methods inside this callback can deadlock the auth lock: run it after.
      setTimeout(() => void useBillingStore.getState().refresh(), 0);
    });
  }, []);
  return store;
}

/** Pays for an export or captions made in this browser. Throws when that isn't possible. */
export async function payForDeviceWork(action: "render" | "captions", seconds: number) {
  const response = await authFetch("/api/credits", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, seconds }),
  });
  if (response.ok) return;
  const body = await response.json().catch(() => ({})) as { error?: string };
  throw new Error(body.error ?? "Couldn’t use your credits. Try again.");
}

export function isSubscribed(state: BillingState) {
  return state.status === "ready" && hasActivePlan(state.balance.plan);
}
