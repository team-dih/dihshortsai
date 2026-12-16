"use client";

import { useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ChevronDown, CircleCheck } from "lucide-react";
import { loadWhop } from "@whop/elements";
import type { CheckoutHandle } from "@whop/elements/checkout";
import { BrandLogo } from "@/components/brand-logo";
import { createButtonClass } from "@/components/marketing/create-link";
import { ThemeToggle } from "@/components/marketing/theme-toggle";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { billingPeriods, defaultBillingPeriod, formatUsd, planFeatures, plans, priceForPeriod } from "@/lib/pricing";
import { authConfigured, authFetch, getAuthClient, returnAfterAuth } from "@/lib/supabase-auth";
import { cn } from "@/lib/utils";

// Checkout is served without cross-origin isolation so the Whop iframe can load. Links out of it
// are plain <a> tags: a full page load gives the next page its isolation headers back.

export function Checkout() {
  const params = useSearchParams();
  const plan = plans.find((p) => p.id === params.get("plan")) ?? plans[0];
  const period = billingPeriods.find((p) => p.id === params.get("period"))
    ?? billingPeriods.find((p) => p.id === defaultBillingPeriod)!;
  const { total, perMonth } = priceForPeriod(plan, period);
  const subtotal = plan.monthlyPriceUsd * period.months;

  return (
    <div className="grid items-start gap-8 md:grid-cols-[1.13fr_1fr] lg:gap-12">
      <section aria-labelledby="checkout-plan" className="rounded-3xl bg-muted p-6 sm:p-8 dark:bg-accent">
        <header className="mb-7 flex items-center justify-between gap-3">
          <a href="/pricing" className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft aria-hidden className="size-3.5" /> Back to plans
          </a>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full page load restores isolation headers */}
          <a href="/" aria-label="Cliploom home"><BrandLogo alt="" className="h-5" /></a>
        </header>
        <p className="text-xs tracking-widest text-muted-foreground uppercase">Your plan</p>
        <h1 id="checkout-plan" className="mt-1.5 text-3xl font-medium tracking-tight">Cliploom {plan.name}</h1>
        <p className="mt-3 flex items-baseline gap-1.5 text-sm text-muted-foreground">
          <strong className="text-4xl font-medium tracking-tight text-foreground tabular-nums">{formatUsd(perMonth)}</strong> / month
        </p>
        <p className="mt-1 text-sm text-muted-foreground">Billed {period.id}. Renews automatically. Cancel anytime.</p>
        <details open className="group my-6 border-y border-foreground/10 py-5 text-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
            What’s included <ChevronDown className="size-4 group-open:rotate-180" />
          </summary>
          <ul className="mt-4 grid gap-3">
            {planFeatures(plan).map((feature) => (
              <li key={feature} className="flex items-center gap-3"><Check aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />{feature}</li>
            ))}
          </ul>
        </details>
        <dl className="grid gap-3 text-sm tabular-nums">
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Subtotal ({period.label.toLowerCase()})</dt><dd>{formatUsd(subtotal)}</dd></div>
          {subtotal > total && (
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Yearly discount</dt><dd>−{formatUsd(subtotal - total)}</dd>
            </div>
          )}
          <div className="mt-1 flex items-center justify-between gap-3 border-t border-foreground/10 pt-4 font-medium">
            <dt>Total before tax</dt><dd className="text-2xl tracking-tight">{formatUsd(total)}</dd>
          </div>
        </dl>
      </section>
      <PaymentPanel key={plan.id + period.id} planId={plan.id} periodId={period.id} />
    </div>
  );
}

type Session =
  | { status: "loading" }
  | { status: "login" }
  | { status: "error"; message: string }
  | { status: "ready"; sessionId: string; email?: string }
  | { status: "done" };

function PaymentPanel({ planId, periodId }: { planId: string; periodId: string }) {
  const { resolvedTheme } = useTheme();
  const [session, setSession] = useState<Session>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    const start = async () => {
      if (!authConfigured) return { status: "error", message: "Accounts aren’t set up on this server yet." } as const;
      const { data } = await getAuthClient().getSession();
      if (!data.session) return { status: "login" } as const;
      const response = await authFetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId, period: periodId }),
      });
      const body = await response.json().catch(() => ({})) as { sessionId?: string; error?: string };
      if (response.status === 401) return { status: "login" } as const;
      if (!response.ok || !body.sessionId) return { status: "error", message: body.error ?? "Couldn’t start checkout. Try again." } as const;
      return { status: "ready", sessionId: body.sessionId, email: data.session.user.email } as const;
    };
    start()
      .catch(() => ({ status: "error", message: "Couldn’t start checkout. Try again." } as const))
      .then((next) => { if (!cancelled) setSession(next); });
    return () => { cancelled = true; };
  }, [planId, periodId]);

  function logIn() {
    returnAfterAuth(window.location.pathname + window.location.search);
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full page load restores isolation headers
    window.location.assign("/login");
  }

  return (
    <div className="grid gap-5 pt-2">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-medium tracking-tight">Checkout</h2>
        <ThemeToggle className="rounded-full" />
      </div>

      {session.status === "loading" && (
        <div role="status" aria-label="Loading checkout" className="grid gap-3">
          <Skeleton className="h-11 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-12 rounded-full" />
        </div>
      )}

      {session.status === "login" && (
        <div className="grid gap-4 text-sm text-muted-foreground">
          <p>Log in or create an account first. Credits are added to the account you subscribe with.</p>
          <Button onClick={logIn} className={cn(createButtonClass, "h-12 w-full justify-center sm:h-12")}>Log in to continue</Button>
        </div>
      )}

      {session.status === "error" && (
        <div className="grid gap-4 text-sm">
          <p role="alert" className="text-destructive-foreground">{session.message}</p>
          <Button variant="outline" className="h-11 w-full rounded-full" onClick={() => window.location.reload()}>Try again</Button>
        </div>
      )}

      {session.status === "ready" && (
        <WhopCheckout
          configurationId={session.sessionId}
          email={session.email}
          dark={resolvedTheme === "dark"}
          onComplete={() => setSession({ status: "done" })}
          onError={() => setSession({ status: "error", message: "Couldn’t load the payment form. Try again." })}
        />
      )}

      {session.status === "done" && (
        <div role="status" className="grid gap-4 text-sm">
          <p className="flex items-center gap-2 text-base font-medium"><CircleCheck aria-hidden className="size-5 text-emerald-500" /> You’re subscribed</p>
          <p className="text-muted-foreground">Your credits will show up in your account within a minute.</p>
          <Button render={<a href="/dashboard" />} className={cn(createButtonClass, "h-12 w-full justify-center sm:h-12")}>Go to dashboard</Button>
        </div>
      )}

      <p className="text-center text-sm text-muted-foreground [&_a]:underline [&_a]:underline-offset-4">
        By paying you agree to our <a href="/terms">Terms</a> and <a href="/refund-policy">Refund Policy</a>.
      </p>
    </div>
  );
}

const appearance = (dark: boolean) => ({ theme: { appearance: dark ? "dark" : "light", accentColor: "blue" } } as const);

/**
 * Whop's checkout element (@whop/elements), opened from the checkout configuration our server
 * created. Everything about the order is fixed when it mounts; only the theme updates live.
 */
function WhopCheckout({ configurationId, email, dark, onComplete, onError }: {
  configurationId: string;
  email?: string;
  dark: boolean;
  onComplete: () => void;
  onError: () => void;
}) {
  const target = useRef<HTMLDivElement>(null);
  const handle = useRef<CheckoutHandle | null>(null);
  const [loading, setLoading] = useState(true);
  const callbacks = useRef({ onComplete, onError, dark });
  useEffect(() => { callbacks.current = { onComplete, onError, dark }; });

  useEffect(() => {
    let destroyed = false;
    loadWhop().then((WhopElements) => {
      if (destroyed || !target.current) return;
      const checkout = WhopElements().checkout.create({
        checkoutConfiguration: configurationId,
        appearance: appearance(callbacks.current.dark),
        onLoadingChange: setLoading,
        onComplete: () => callbacks.current.onComplete(),
      });
      checkout.create("checkout", email ? { buyerEmail: email } : {}).mount(target.current);
      handle.current = checkout;
    }, () => { if (!destroyed) callbacks.current.onError(); });
    return () => {
      destroyed = true;
      handle.current?.destroy();
      handle.current = null;
    };
  }, [configurationId, email]);

  useEffect(() => { handle.current?.update({ appearance: appearance(dark) }); }, [dark]);

  return (
    <div className="relative min-h-96">
      {loading && <Skeleton aria-label="Loading payment form" className="absolute inset-0 rounded-xl" />}
      <div ref={target} />
    </div>
  );
}
