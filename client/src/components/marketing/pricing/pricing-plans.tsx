"use client";

import { Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { pricingNotice, referenceVideo, videoCredits } from "@/lib/pricing";
import { PlanCards } from "./plan-cards";
import styles from "./pricing-plans.module.css";

export function PricingPlans() {
  const referenceCredits = videoCredits(referenceVideo);

  return (
    <section className={`${styles.tokens} ${styles.section}`} aria-labelledby="pricing-title">
      <header className={styles.heading}>
        <Badge className={styles.badge}><Tag size={12} /> Pricing</Badge>
        <h1 id="pricing-title">Plans Made for<br />Teams of All Sizes</h1>
        <p>From solo creators to studios, choose the<br /> right plan for your next video.</p>
      </header>
      <PlanCards />
      <p className={styles.notice}>{pricingNotice} Estimates use {referenceCredits} credits for a one-minute video with an AI script, voiceover and captions.</p>
    </section>
  );
}
