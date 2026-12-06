"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Coins, Info } from "lucide-react";
import PixelCard from "./pixel-card";
import { RainbowButton } from "@/components/marketing/rainbow-button";
import { SlidingSelector } from "@/components/marketing/sliding-selector";
import { brandRainbow, primaryRainbow } from "@/components/marketing/brand";
import { SectionHeading, Serif } from "@/components/marketing/section-heading";
import {
  billingPeriods,
  defaultBillingPeriod,
  formatUsd,
  plans,
  priceForPeriod,
  pricingNotice,
  referenceVideo,
  videoCredits,
  type BillingPeriod,
  type Plan,
} from "@/lib/pricing";
import { cn } from "@/lib/utils";

const maxDiscount = Math.round(Math.max(...billingPeriods.map((p) => p.discount)) * 100);
const referenceCredits = videoCredits(referenceVideo);

function billedLabel(plan: Plan, period: BillingPeriod) {
  if (period.months === 1) return "Billed monthly";
  const { total } = priceForPeriod(plan, period);
  return period.months === 12 ? `Billed ${formatUsd(total)} yearly` : `Billed ${formatUsd(total)} every ${period.months} months`;
}

export function PricingPlans() {
  const [periodId, setPeriodId] = useState(defaultBillingPeriod);
  const [selectedPlan, setSelectedPlan] = useState(plans.find((p) => p.highlighted)?.id ?? plans[0].id);
  const period = billingPeriods.find((p) => p.id === periodId) ?? billingPeriods[0];

  return (
    <section className="section-container pt-32 md:pt-40">
      <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          as="h1"
          eyebrow="PRICING"
          description={`Every plan includes monthly credits for voiceover, captions and rendering. Pay for 3 months or a year up front and save up to ${maxDiscount}%.`}
        >
          Your short-form <Serif>studio.</Serif>
        </SectionHeading>

        <div className="w-full max-w-md shrink-0 md:w-[22rem]">
          <SlidingSelector
            label="Billing period"
            variant="plan"
            radioName="billing-period"
            value={period.label}
            onSelect={(label) => setPeriodId(billingPeriods.find((p) => p.label === label)?.id ?? defaultBillingPeriod)}
            options={billingPeriods.map((p) => ({
              label: p.label,
              content: (
                <span className="flex flex-col items-center leading-tight">
                  <span className="font-medium">{p.label}</span>
                  <span className="mt-0.5 text-[11px] opacity-70">
                    {p.discount ? `Save ${Math.round(p.discount * 100)}%` : "No commitment"}
                  </span>
                </span>
              ),
            }))}
          />
        </div>
      </div>

      <div className="mt-10 grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
        {plans.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            period={period}
            selected={selectedPlan === plan.id}
            onSelect={() => setSelectedPlan(plan.id)}
          />
        ))}
      </div>

      <p className="mt-8 flex items-start gap-2.5 rounded-2xl bg-foreground/[0.03] p-4 text-sm leading-relaxed text-muted-foreground ring-1 ring-foreground/[0.08] ring-inset">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>
          {pricingNotice} Video estimates assume a one-minute {referenceVideo.name.toLowerCase()} with voiceover and captions, at {referenceCredits} credits.
        </span>
      </p>
    </section>
  );
}

function PlanCard({
  plan,
  period,
  selected,
  onSelect,
}: {
  plan: Plan;
  period: BillingPeriod;
  selected: boolean;
  onSelect: () => void;
}) {
  const { perMonth } = priceForPeriod(plan, period);
  const discounted = period.discount > 0;
  const videos = Math.floor(plan.creditsPerMonth / referenceCredits);

  return (
    <article className="relative min-w-0" onClick={onSelect}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 translate-x-1 translate-y-1 rounded-[24px] border border-r-4 border-b-4 border-foreground/15 bg-card"
      />
      <PixelCard
        variant="default"
        theme="dark"
        colors={["#77767c", "#929197", "#aeacb2"]}
        shape="square"
        gap={13}
        pixelSize={2}
        speed={22}
        intro={false}
        trigger={selected ? "always" : "hover"}
        noFocus={false}
        spotlight={0.28}
        glow={0.18}
        glowColor="#929197"
        radius={24}
        className="relative z-10 w-full"
        style={{
          width: "100%",
          height: "100%",
          background: "var(--card)",
          "--pixel-card-edge": "color-mix(in srgb, var(--foreground) 10%, transparent)",
          "--pixel-card-edge-active": "color-mix(in srgb, var(--foreground) 20%, transparent)",
          "--pixel-card-highlight": "color-mix(in srgb, var(--foreground) 3%, transparent)",
          "--pixel-card-shadow": "none",
        }}
      >
        <div className="flex h-full w-full flex-col p-6 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-2xl font-medium tracking-tight text-foreground">{plan.name}</h3>
            {plan.highlighted && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary ring-1 ring-primary/25 ring-inset">
                Recommended
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">{plan.tagline}</p>

          <div className="mt-5 border-y border-border/70 py-4">
            <div className="flex items-baseline gap-2">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={perMonth}
                  initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                  transition={{ duration: 0.25 }}
                  className="text-4xl font-medium tracking-tight text-foreground tabular-nums"
                >
                  {formatUsd(perMonth)}
                </motion.span>
              </AnimatePresence>
              <span className="text-sm text-muted-foreground">/ month</span>
              {discounted && (
                <span className="text-sm text-muted-foreground/70 line-through tabular-nums">{formatUsd(plan.monthlyPriceUsd)}</span>
              )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{billedLabel(plan, period)}</p>
          </div>

          <div className="mt-5 mb-7 rounded-2xl bg-foreground/[0.03] p-4 ring-1 ring-foreground/[0.07] ring-inset">
            <p className="flex items-center gap-2 text-[15px] font-medium text-foreground">
              <Coins aria-hidden="true" className="size-4 text-primary" />
              {plan.creditsPerMonth.toLocaleString("en-US")} credits / month
            </p>
            <p className="mt-1 text-[13px] text-muted-foreground">
              About {videos} sixty-second videos · Top up at $1 for {plan.topUpCreditsPerDollar} credits
            </p>
          </div>

          <RainbowButton
            asChild
            href="/billing"
            variant="outline"
            size="lg"
            className={cn("mt-auto w-full rounded-xl", plan.highlighted && primaryRainbow.className)}
            style={plan.highlighted ? primaryRainbow.style : brandRainbow}
          >
            Choose {plan.name}
            <ArrowRight aria-hidden="true" className="transition-transform duration-200 group-hover:-rotate-45" />
          </RainbowButton>
        </div>
      </PixelCard>
    </article>
  );
}
