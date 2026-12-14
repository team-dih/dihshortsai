"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Check, ChevronDown, CreditCard, Landmark, LockKeyhole, Wallet } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { createButtonClass } from "@/components/marketing/create-link";
import { ThemeToggle } from "@/components/marketing/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { billingPeriods, defaultBillingPeriod, formatUsd, planFeatures, plans, priceForPeriod } from "@/lib/pricing";
import { cn } from "@/lib/utils";

const methods = [
  { name: "Apple Pay", logo: "apple-pay.png", detail: "Confirm the subscription in your Apple Wallet." },
  { name: "Google Pay", logo: "google.svg", detail: "Choose a saved payment method in Google Pay." },
  { name: "Card", icon: CreditCard, detail: "Enter your credit or debit card details with the payment provider." },
  { name: "ACH", icon: Landmark, detail: "Connect a US bank account and authorize a bank transfer." },
  { name: "PayPal", logo: "paypal.png", detail: "Sign in to PayPal to approve the subscription." },
];

export function Checkout() {
  const params = useSearchParams();
  const plan = plans.find((p) => p.id === params.get("plan")) ?? plans[0];
  const period = billingPeriods.find((p) => p.id === params.get("period"))
    ?? billingPeriods.find((p) => p.id === defaultBillingPeriod)!;
  const { total, perMonth } = priceForPeriod(plan, period);
  const subtotal = plan.monthlyPriceUsd * period.months;
  const cadence = period.months === 3 ? "every 3 months" : period.id;

  return (
    <div className="grid items-start gap-8 md:grid-cols-[1.13fr_1fr] lg:gap-12">
      <section aria-labelledby="checkout-plan" className="rounded-3xl bg-muted p-6 sm:p-8 dark:bg-accent">
        <header className="mb-7 flex items-center justify-between gap-3">
          <Link href="/pricing" className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft aria-hidden className="size-3.5" /> Back to plans
          </Link>
          <Link href="/" aria-label="Cliploom home"><BrandLogo alt="" className="h-5" /></Link>
        </header>
        <p className="text-xs tracking-widest text-muted-foreground uppercase">Your plan</p>
        <h1 id="checkout-plan" className="mt-1.5 text-3xl font-medium tracking-tight">Cliploom {plan.name}</h1>
        <p className="mt-3 flex items-baseline gap-1.5 text-sm text-muted-foreground">
          <strong className="text-4xl font-medium tracking-tight text-foreground tabular-nums">{formatUsd(perMonth)}</strong> / month
        </p>
        <p className="mt-1 text-sm text-muted-foreground">Billed {cadence}. Renews automatically. Cancel anytime.</p>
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
          {period.discount > 0 && (
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Plan discount ({Math.round(period.discount * 100)}%)</dt><dd>−{formatUsd(subtotal - total)}</dd>
            </div>
          )}
          <div className="mt-1 flex items-center justify-between gap-3 border-t border-foreground/10 pt-4 font-medium">
            <dt>Total before tax</dt><dd className="text-2xl tracking-tight">{formatUsd(total)}</dd>
          </div>
        </dl>
      </section>
      <PaymentForm key={plan.id + period.id} total={formatUsd(total)} cadence={cadence} />
    </div>
  );
}

function PaymentForm({ total, cadence }: { total: string; cadence: string }) {
  const [method, setMethod] = useState(methods[0].name);
  const [review, setReview] = useState(false);

  return (
    <form className="grid gap-5 bg-background pt-2" onSubmit={(event) => { event.preventDefault(); setReview(true); }} onChange={() => setReview(false)}>
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-medium tracking-tight">Checkout</h2>
        <ThemeToggle className="rounded-full" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="receipt">Receipt email</Label>
          <Input required id="receipt" type="email" autoComplete="email" placeholder="you@example.com" className="rounded-xl py-1.5 shadow-none before:shadow-none" />
      </div>
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-medium">Payment method</legend>
        <div className="divide-y overflow-hidden rounded-xl bg-muted/30">
          {methods.map(({ name, icon: Icon, logo, detail }) => (
            <label key={name} className="block cursor-pointer px-4 py-3.5 text-sm hover:bg-foreground/3 has-checked:bg-foreground/4">
              <span className="flex items-center gap-3 font-medium">
                <input type="radio" name="method" value={name} checked={method === name} onChange={() => setMethod(name)} className="size-4 accent-blue-600" />
                <span className="flex h-5.5 w-8.5 shrink-0 items-center justify-center rounded-sm bg-white text-zinc-900">
                  {Icon ? <Icon className="size-4" /> : (
                    <Image src={`/brand/${logo}`} alt="" width={24} height={24} unoptimized className={name === "PayPal" ? "size-4" : "h-full w-auto"} />
                  )}
                </span>
                {name}
              </span>
              {method === name && (
                <span className="mt-4 ml-7 flex gap-3 pb-2 text-muted-foreground">
                  <Wallet className="size-4 shrink-0" />{detail}
                </span>
              )}
            </label>
          ))}
        </div>
      </fieldset>
      <Button type="submit" className={cn(createButtonClass, "h-12 w-full justify-center sm:h-12")}>
        <LockKeyhole /> Review payment · {total}
      </Button>
      <div className="space-y-2 text-center text-sm text-muted-foreground [&_a]:underline [&_a]:underline-offset-4">
        <p className="mx-auto max-w-72">
          By continuing, you agree to Whop’s{" "}
          <a href="https://whop.com/buyer-terms/">Buyer Terms of Service</a> and{" "}
          <a href="https://whop.com/privacy/">Privacy Policy</a>.
        </p>
        <p>Powered by <span className="font-semibold">Whop</span></p>
        <p className="pt-3">By paying you agree to our <Link href="/terms">Terms</Link> and <Link href="/refund-policy">Refund Policy</Link>.</p>
      </div>
      <p role="status" className="text-center text-xs text-muted-foreground">
        {review ? `Preview only. You selected ${method} for ${total} ${cadence} before tax. No payment was taken.` : "Checkout preview only. Billing hasn’t launched yet."}
      </p>
    </form>
  );
}
