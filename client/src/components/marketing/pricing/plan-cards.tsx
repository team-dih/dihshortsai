"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SlidingSelector } from "@/components/marketing/sliding-selector";
import { billingPeriods, defaultBillingPeriod, formatUsd, planFeatures, plans, priceForPeriod } from "@/lib/pricing";
import styles from "./pricing-plans.module.css";

/**
 * The billing period toggle and a card for each plan. Used on /pricing and in the editor's
 * pricing popup. Checkout links are plain <a> tags: checkout needs a full page load for its headers.
 */
export function PlanCards() {
  const [periodId, setPeriodId] = useState(defaultBillingPeriod);
  const period = billingPeriods.find((option) => option.id === periodId)!;

  return (
    <div className={styles.tokens}>
      <div className={styles.period}>
        <SlidingSelector label="Billing period" variant="plan" radioName="billing-period" value={period.label}
          options={billingPeriods.map((p) => ({ label: p.label, content: p.discount ? `${p.label} · −${Math.round(p.discount * 100)}%` : p.label }))}
          onSelect={(label) => setPeriodId(billingPeriods.find((p) => p.label === label)!.id)} />
      </div>
      <div className={styles.grid}>
        {plans.map((plan) => {
          const { perMonth, total } = priceForPeriod(plan, period);
          const features = planFeatures(plan);
          return (
            <Card key={plan.id} render={<article />} className={styles.card} data-featured={plan.highlighted}>
              <h2>{plan.name}</h2>
              <p className={styles.price}>{formatUsd(perMonth)} <small>/ month</small></p>
              <p className={styles.tagline}>{plan.tagline}</p>
              <Button render={<a href={`/checkout?plan=${plan.id}&period=${period.id}`} />} className={styles.action}>Choose {plan.name}</Button>
              <p className={styles.billing}>{period.months === 1 ? "Billed monthly" : `Billed ${formatUsd(total)} ${period.months === 12 ? "yearly" : "every 3 months"}`}</p>
              <div className={styles.features}>
                <h3>{plan.name} plan includes</h3>
                <ul>{features.map((feature) => <li key={feature}><Check size={14} aria-hidden="true" />{feature}</li>)}</ul>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
