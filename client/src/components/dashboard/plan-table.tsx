"use client";

import Link from "next/link";
import { useState } from "react";

import { SectionHeading } from "@/components/dashboard/page-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import {
  billingPeriods, defaultBillingPeriod, formatUsd, plans, priceForPeriod, videoCredits, videoEstimates,
  type BillingPeriod,
} from "@/lib/pricing";

const fakeText = videoEstimates.find((v) => v.template === "fake-text");
const perVideo = fakeText ? videoCredits(fakeText) : 25;

/**
 * Every plan side by side, with what its credits buy in one-minute Fake Text videos and a button
 * to buy it. Checkout links are plain <a> tags: checkout needs a full page load for its headers.
 */
export function PlanTable({ currentPlan, currentPeriod }: { currentPlan?: string; currentPeriod?: string | null }) {
  const [periodId, setPeriodId] = useState<BillingPeriod["id"]>(
    billingPeriods.find((p) => p.id === currentPeriod)?.id ?? defaultBillingPeriod,
  );
  const period = billingPeriods.find((p) => p.id === periodId)!;
  const subscribed = plans.some((p) => p.id === currentPlan);

  return (
    <section aria-labelledby="plans" className="space-y-3">
      <SectionHeading
        id="plans"
        title="Plans"
        description={`A one-minute Fake Text uses about ${perVideo} credits.`}
        action={
          <div className="flex items-center gap-2">
            <SegmentedControl size="sm" role="radiogroup" aria-label="Billing period">
              {billingPeriods.map((p) => (
                <SegmentedControlItem key={p.id} role="radio" aria-checked={p.id === periodId}
                  data-checked={p.id === periodId ? "" : undefined} onClick={() => setPeriodId(p.id)}>
                  {p.label}{p.discount ? <span className="text-muted-foreground"> −{Math.round(p.discount * 100)}%</span> : null}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
            <Button variant="ghost" size="sm" className="-me-2.5" render={<Link href="/pricing" />}>Full pricing</Button>
          </div>
        }
      />
      <Card framed className="overflow-hidden">
        <div aria-hidden="true" className="hidden gap-4 border-b bg-muted/60 px-5 py-2 text-xs font-medium text-muted-foreground sm:grid sm:grid-cols-[minmax(0,1fr)_7rem_7rem_7rem_6.5rem]">
          <span>Plan</span>
          <span className="text-right">Price</span>
          <span className="text-right">Credits a month</span>
          <span className="text-right">Fake Text videos</span>
          <span />
        </div>
        <ul className="divide-y">
          {plans.map((plan) => {
            const { perMonth, total } = priceForPeriod(plan, period);
            const current = plan.id === currentPlan && period.id === currentPeriod;
            return (
              <li key={plan.id} className="grid grid-cols-2 gap-x-4 gap-y-1 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_7rem_7rem_7rem_6.5rem] sm:items-center">
                <div className="col-span-2 min-w-0 sm:col-span-1">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {plan.name}
                    {plan.id === currentPlan
                      ? <Badge variant="success">Your plan</Badge>
                      : plan.highlighted && <Badge variant="info">Recommended</Badge>}
                  </p>
                  <p className="text-[13px] text-muted-foreground">{plan.tagline}</p>
                </div>
                <p className="text-sm tabular-nums sm:text-right">
                  {formatUsd(perMonth)}<span className="text-muted-foreground">/mo</span>
                  {period.id === "yearly" && <span className="block text-xs text-muted-foreground">{formatUsd(total)} a year</span>}
                </p>
                <p className="text-sm text-muted-foreground tabular-nums sm:text-right">
                  {plan.creditsPerMonth.toLocaleString()}<span className="sm:hidden"> credits</span>
                </p>
                <p className="text-sm tabular-nums sm:text-right">
                  <span className="sm:hidden text-muted-foreground">About </span>{Math.floor(plan.creditsPerMonth / perVideo).toLocaleString()}<span className="sm:hidden text-muted-foreground"> Fake Text videos</span>
                </p>
                <div className="sm:text-right">
                  {current
                    ? <Button size="sm" variant="outline" disabled className="w-full sm:w-auto">Current</Button>
                    : (
                      <Button size="sm" variant={plan.highlighted && !subscribed ? "default" : "outline"} className="w-full sm:w-auto"
                        render={<a href={`/checkout?plan=${plan.id}&period=${period.id}`} />}>
                        {subscribed ? "Switch" : "Buy"}
                      </Button>
                    )}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </section>
  );
}
