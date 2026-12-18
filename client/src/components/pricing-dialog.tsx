"use client";

import Link from "next/link";
import { create } from "zustand";

import { PlanCards } from "@/components/marketing/pricing/plan-cards";
import { Dialog, DialogDescription, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { toastManager } from "@/components/ui/toast";
import { isSubscribed, useBilling, useBillingStore, type BillingState } from "@/lib/billing/client";
import { formatCredits } from "@/lib/pricing";
import { returnAfterAuth } from "@/lib/supabase-auth";

export const usePricingDialog = create<{ open: boolean }>()(() => ({ open: false }));

/** The billing state once it has loaded. <PricingDialog /> must be mounted, as it starts the loading. */
async function settledBilling(): Promise<BillingState> {
  if (useBillingStore.getState().state.status === "error") await useBillingStore.getState().refresh();
  const { state } = useBillingStore.getState();
  if (state.status !== "loading") return state;
  return new Promise(resolve => {
    const stop = useBillingStore.subscribe(({ state }) => {
      if (state.status === "loading") return;
      stop();
      resolve(state);
    });
  });
}

/** Infinite without a plan, where credits aren't what is missing. */
const creditsLeft = (billing: BillingState) => billing.status === "ready" && isSubscribed(billing)
  ? billing.balance.planCredits + billing.balance.topupCredits : Infinity;

/**
 * Whether the user can use a paid feature that costs `credits`. Without a plan it opens the pricing popup and
 * resolves to false. Building and previewing a video never needs this.
 */
export async function requirePlan(credits = 0): Promise<boolean> {
  let billing = await settledBilling();
  if (creditsLeft(billing) < credits) {
    // Credits may have been bought in another tab since the balance was loaded.
    await useBillingStore.getState().refresh();
    billing = await settledBilling();
  }
  if (isSubscribed(billing)) {
    const left = creditsLeft(billing);
    if (left >= credits) return true;
    toastManager.add({
      type: "warning",
      title: "Not enough credits",
      description: `This uses ${formatCredits(credits)} and you have ${left.toLocaleString("en-US")} left.`,
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- runs outside React, so there is no router
      actionProps: { children: "Get credits", onClick: () => window.location.assign("/billing") },
    });
    return false;
  }
  if (billing.status === "error") {
    toastManager.add({ type: "error", title: "Couldn’t check your plan", description: billing.message });
    return false;
  }
  usePricingDialog.setState({ open: true });
  // The plan may have been bought in another tab: check again, and close the popup if so.
  void useBillingStore.getState().refresh().then(() => {
    if (isSubscribed(useBillingStore.getState().state)) usePricingDialog.setState({ open: false });
  });
  return false;
}

/** Runs a paid action and updates the balance after it, or shows what is missing instead. */
export async function withPlan(action: () => unknown, credits?: number) {
  if (!await requirePlan(credits)) return;
  try {
    await action();
  } finally {
    void useBillingStore.getState().refresh();
  }
}

/** The plans, shown when someone without one exports a video or uses a paid feature. */
export function PricingDialog() {
  const open = usePricingDialog(state => state.open);
  const { state: billing } = useBilling();
  return <Dialog open={open} onOpenChange={next => usePricingDialog.setState({ open: next })}>
    <DialogPopup className="sm:max-w-5xl">
      <DialogHeader className="text-center">
        <DialogTitle>Choose a plan to continue</DialogTitle>
        <DialogDescription>
          Exports, AI scripts, voiceovers and captions need a plan. Your project is saved in this browser.
          {billing.status === "signed-out" && <>
            {" "}Already have one?{" "}
            <Link href="/login" className="font-medium text-foreground underline underline-offset-4" onClick={() => {
              returnAfterAuth(window.location.pathname);
              usePricingDialog.setState({ open: false });
            }}>Log in</Link>
          </>}
        </DialogDescription>
      </DialogHeader>
      <DialogPanel><PlanCards /></DialogPanel>
    </DialogPopup>
  </Dialog>;
}
