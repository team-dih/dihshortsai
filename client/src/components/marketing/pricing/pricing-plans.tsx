"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SlidingSelector } from "@/components/marketing/sliding-selector";
import {
  billingPeriods, defaultBillingPeriod, formatUsd, plans, priceForPeriod,
  pricingNotice, referenceVideo, videoCredits,
} from "@/lib/pricing";
import styles from "./pricing-plans.module.css";

export function PricingPlans() {
  const [periodId, setPeriodId] = useState(defaultBillingPeriod);
  const period = billingPeriods.find((option) => option.id === periodId)!;
  const referenceCredits = videoCredits(referenceVideo);

  return (
    <section className={styles.section} aria-labelledby="pricing-title">
      <header className={styles.heading}>
        <Badge className={styles.badge}><Tag size={12} /> Pricing</Badge>
        <h1 id="pricing-title">Plans Made for<br />Teams of All Sizes</h1>
        <p>From solo creators to studios, choose the<br /> right plan for your next video.</p>
      </header>
      <div className={styles.grid}>
        {plans.map((plan) => {
          const { perMonth, total } = priceForPeriod(plan, period);
          const features = [
            `${plan.creditsPerMonth.toLocaleString("en-US")} monthly credits`,
            `About ${Math.floor(plan.creditsPerMonth / referenceCredits)} one-minute videos`,
            "AI voiceovers and captions",
            "1080p video rendering",
            `Top up at ${plan.topUpCreditsPerDollar} credits per dollar`,
          ];
          return (
            <Card key={plan.id} render={<article />} className={styles.card} data-featured={plan.highlighted}>
              <h2>{plan.name}</h2>
              <p className={styles.price}>{formatUsd(perMonth)} <small>/ month</small></p>
              <p className={styles.tagline}>{plan.tagline}</p>
              <Button render={<Link href="/billing" />} className={styles.action}>Choose {plan.name}</Button>
              <p className={styles.billing}>{period.months === 1 ? "Billed monthly" : `Billed ${formatUsd(total)} ${period.months === 12 ? "yearly" : "every 3 months"}`}</p>
              <div className={styles.features}>
                <h3>{plan.name} plan includes</h3>
                <ul>{features.map((feature) => <li key={feature}><Check size={14} aria-hidden="true" />{feature}</li>)}</ul>
              </div>
            </Card>
          );
        })}
      </div>
      <div className={styles.period}>
        <SlidingSelector label="Billing period" variant="plan" radioName="billing-period" value={period.label}
          options={billingPeriods.map((p) => ({ label: p.label, content: p.discount ? `${p.label} · −${Math.round(p.discount * 100)}%` : p.label }))}
          onSelect={(label) => setPeriodId(billingPeriods.find((p) => p.label === label)!.id)} />
      </div>
      <p className={styles.notice}>{pricingNotice} Estimates use {referenceCredits} credits per minute with narration and captions.</p>
    </section>
  );
}
