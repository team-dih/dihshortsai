import Link from "next/link";

import { SectionHeading } from "@/components/dashboard/page-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatUsd, plans, pricingNotice, videoCredits, videoEstimates } from "@/lib/pricing";

const fakeText = videoEstimates.find((v) => v.template === "fake-text");
const perVideo = fakeText ? videoCredits(fakeText) : 25;

/** Every plan side by side, with what its credits buy in one-minute Fake Text videos. */
export function PlanTable() {
  return (
    <section aria-labelledby="plans" className="space-y-3">
      <SectionHeading
        id="plans"
        title="Plans"
        description={`A one-minute Fake Text uses about ${perVideo} credits.`}
        action={<Button variant="ghost" size="sm" className="-me-2.5" render={<Link href="/pricing" />}>Full pricing</Button>}
      />
      <Card framed className="overflow-hidden">
        <div aria-hidden="true" className="hidden gap-4 border-b bg-muted/60 px-5 py-2 text-xs font-medium text-muted-foreground sm:grid sm:grid-cols-[minmax(0,1fr)_6rem_7rem_8rem]">
          <span>Plan</span>
          <span className="text-right">Price</span>
          <span className="text-right">Credits a month</span>
          <span className="text-right">Fake Text videos</span>
        </div>
        <ul className="divide-y">
          {plans.map((plan) => (
            <li key={plan.id} className="grid grid-cols-2 gap-x-4 gap-y-1 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_6rem_7rem_8rem] sm:items-center">
              <div className="col-span-2 min-w-0 sm:col-span-1">
                <p className="flex items-center gap-2 text-sm font-medium">
                  {plan.name}
                  {plan.highlighted && <Badge variant="info">Recommended</Badge>}
                </p>
                <p className="text-[13px] text-muted-foreground">{plan.tagline}</p>
              </div>
              <p className="text-sm tabular-nums sm:text-right">
                {formatUsd(plan.monthlyPriceUsd)}<span className="text-muted-foreground">/mo</span>
              </p>
              <p className="text-sm text-muted-foreground tabular-nums sm:text-right">
                {plan.creditsPerMonth.toLocaleString()}<span className="sm:hidden"> credits</span>
              </p>
              <p className="col-span-2 text-sm tabular-nums sm:col-span-1 sm:text-right">
                <span className="sm:hidden text-muted-foreground">About </span>{Math.floor(plan.creditsPerMonth / perVideo).toLocaleString()}<span className="sm:hidden text-muted-foreground"> Fake Text videos a month</span>
              </p>
            </li>
          ))}
        </ul>
      </Card>
      <p className="text-[13px] text-pretty text-muted-foreground">{pricingNotice}</p>
    </section>
  );
}
