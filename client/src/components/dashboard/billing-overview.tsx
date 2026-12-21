"use client";

import { ArrowDownLeft, ArrowUpRight, History, RefreshCw, Zap } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { SectionHeading } from "@/components/dashboard/page-heading";
import { PlanTable } from "@/components/dashboard/plan-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { Skeleton } from "@/components/ui/skeleton";
import { useBilling, useBillingStore } from "@/lib/billing/client";
import type { CreditBalance, CreditEvent } from "@/lib/billing/types";
import { billingPeriods, formatUsd, plans, pricingNotice, topUpAmountsUsd } from "@/lib/pricing";
import { authFetch } from "@/lib/supabase-auth";
import { cn } from "@/lib/utils";

const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });
const formatDate = (value: string | null) => (value ? dateFormat.format(new Date(value)) : "");

/** The billing tab: current plan and credits, buying more credits, every plan, and past usage. */
export function BillingOverview() {
  const { state, refresh } = useBilling();

  // Credits bought in another tab or just after checkout show up without a reload.
  useEffect(() => {
    // The auth subscription already starts the initial balance request.
    if (useBillingStore.getState().state.status !== "loading") void refresh();
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh]);

  if (state.status === "loading") {
    return (
      <div aria-busy="true" aria-label="Loading billing" className="grid gap-4">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  }

  if (state.status !== "ready") {
    const signedOut = state.status === "signed-out";
    return (
      <>
        <Card framed className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="space-y-1">
            <p className="text-sm font-medium">{signedOut ? "Log in to see your plan" : "Couldn’t load your plan"}</p>
            <p className="max-w-xl text-[13px] text-pretty text-muted-foreground">
              {signedOut ? "Plans and credits belong to your account." : state.message}
            </p>
          </div>
          {signedOut
            ? <Button render={<a href="/login" />}>Log in</Button>
            : <Button variant="outline" onClick={() => void refresh()}>Try again</Button>}
        </Card>
        <PlanTable />
      </>
    );
  }

  const { balance } = state;
  return (
    <>
      <PlanSummary balance={balance} />
      <BuyCredits balance={balance} />
      <PlanTable currentPlan={balance.plan} currentPeriod={balance.period} />
      <UsageHistory />
      <p className="text-[13px] text-pretty text-muted-foreground">{pricingNotice}</p>
    </>
  );
}

function PlanSummary({ balance }: { balance: CreditBalance }) {
  const plan = plans.find((p) => p.id === balance.plan);
  const period = billingPeriods.find((p) => p.id === balance.period);
  const total = balance.planCredits + balance.topupCredits;
  const used = balance.monthlyCredits ? Math.min(1, balance.planCredits / balance.monthlyCredits) : 0;

  return (
    <section aria-labelledby="plan-summary" className="space-y-3">
      <SectionHeading id="plan-summary" title="Plan and credits" />
      <Card framed className="divide-y overflow-hidden">
        <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0 space-y-0.5">
            <p className="flex items-center gap-2 text-sm font-medium">
              {plan ? `${plan.name} plan` : "No plan"}
              {plan && period && <Badge variant="outline">{period.label}</Badge>}
            </p>
            <p className="max-w-xl text-[13px] text-pretty text-muted-foreground">
              {plan
                ? `Active through ${formatDate(balance.activeUntil)} and renews automatically unless you cancel.`
                : "Build and preview videos for free. Choose a plan below to export them and use AI features."}
            </p>
          </div>
          {!plan && <Button render={<a href="#plans" />}>Choose a plan</Button>}
        </div>

        <dl className="grid gap-px bg-border sm:grid-cols-3">
          <div className="bg-card px-5 py-4 sm:px-6">
            <dt className="flex items-center gap-1.5 text-[13px] text-muted-foreground"><Zap aria-hidden="true" className="size-4 text-blue-500" /> Credits left</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{total.toLocaleString()}</dd>
          </div>
          <div className="bg-card px-5 py-4 sm:px-6">
            <dt className="text-[13px] text-muted-foreground">Plan credits</dt>
            <dd className="mt-1 text-sm tabular-nums">
              <span className="text-lg font-semibold">{balance.planCredits.toLocaleString()}</span>
              <span className="text-muted-foreground"> of {balance.monthlyCredits.toLocaleString()}</span>
            </dd>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-foreground/10" aria-hidden="true">
              <div className="h-full rounded-full bg-blue-500" style={{ width: `${used * 100}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground">
              {balance.nextRefillAt ? `Refills ${formatDate(balance.nextRefillAt)}` : "Refill monthly with a plan"}
            </p>
          </div>
          <div className="bg-card px-5 py-4 sm:px-6">
            <dt className="text-[13px] text-muted-foreground">Bought credits</dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums">{balance.topupCredits.toLocaleString()}</dd>
            <p className="mt-1.5 text-xs text-muted-foreground">Never expire. Used after plan credits.</p>
          </div>
        </dl>
      </Card>
    </section>
  );
}

function BuyCredits({ balance }: { balance: CreditBalance }) {
  const plan = plans.find((p) => p.id === balance.plan);
  const [amount, setAmount] = useState<number>(topUpAmountsUsd[1]);
  const rates = plans.map((p) => `${p.topUpCreditsPerDollar} on ${p.name}`).join(", ");

  return (
    <section aria-labelledby="buy-credits" className="space-y-3">
      <SectionHeading id="buy-credits" title="Buy more credits" description={`Credits per dollar depend on your plan: ${rates}.`} />
      <Card framed className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="grid gap-2">
          <SegmentedControl role="radiogroup" aria-label="Amount">
            {topUpAmountsUsd.map((value) => (
              <SegmentedControlItem key={value} role="radio" aria-checked={value === amount} disabled={!plan}
                data-checked={value === amount ? "" : undefined} onClick={() => setAmount(value)} className="tabular-nums">
                {formatUsd(value)}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          <p className="text-[13px] text-muted-foreground tabular-nums" aria-live="polite">
            {plan
              ? <><span className="font-medium text-foreground">{(amount * plan.topUpCreditsPerDollar).toLocaleString()} credits</span> at {plan.name}’s {plan.topUpCreditsPerDollar} per dollar</>
              : "Subscribe to a plan to buy more credits."}
          </p>
        </div>
        {plan
          ? <Button render={<a href={`/checkout?topup=${amount}`} />}>Buy {formatUsd(amount)} of credits</Button>
          : <Button disabled>Buy credits</Button>}
      </Card>
    </section>
  );
}

const eventIcons = { plan: RefreshCw, refill: RefreshCw, topup: ArrowDownLeft, usage: ArrowUpRight } as const;

type History = { status: "loading" } | { status: "error" } | { status: "ready"; events: CreditEvent[] };

function UsageHistory() {
  const [history, setHistory] = useState<History>({ status: "loading" });

  const load = useCallback(async () => {
    try {
      const response = await authFetch("/api/credits/history");
      if (!response.ok) throw new Error();
      const { events } = await response.json() as { events: CreditEvent[] };
      setHistory({ status: "ready", events });
    } catch {
      setHistory((current) => current.status === "ready" ? current : { status: "error" });
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch on mount; state is set after the request resolves
    void load();
  }, [load]);

  return (
    <section aria-labelledby="usage" className="space-y-3">
      <SectionHeading id="usage" title="Usage history" description="Credits added and spent, newest first." />
      <Card framed className="overflow-hidden">
        {history.status === "loading" && (
          <ul aria-busy="true" className="divide-y">
            {[0, 1, 2].map((i) => <li key={i} className="px-5 py-3.5"><Skeleton className="h-4 w-2/3" /></li>)}
          </ul>
        )}
        {history.status === "error" && (
          <div className="flex items-center justify-between gap-4 px-5 py-4 text-sm">
            <p className="text-muted-foreground">Couldn’t load your usage history.</p>
            <Button size="sm" variant="outline" onClick={() => void load()}>Try again</Button>
          </div>
        )}
        {history.status === "ready" && !history.events.length && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon"><History aria-hidden="true" /></EmptyMedia>
              <EmptyTitle>No usage yet</EmptyTitle>
              <EmptyDescription>Plan payments, credit purchases and spent credits will show up here.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
        {history.status === "ready" && history.events.length > 0 && (
          <ul className="divide-y">
            {history.events.map((event) => {
              const Icon = eventIcons[event.kind] ?? RefreshCw;
              return (
                <li key={event.id} className="flex items-center gap-3 px-5 py-3 sm:px-6">
                  <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{event.description}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(event.createdAt)}</p>
                  </div>
                  <p className={cn("text-sm font-medium tabular-nums", event.credits > 0 && "text-success-foreground")}>
                    {event.credits > 0 ? "+" : "−"}{Math.abs(event.credits).toLocaleString()}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </section>
  );
}
