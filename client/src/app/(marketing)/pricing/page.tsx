import type { Metadata } from "next";

import { FAQ } from "@/components/marketing/faq";
import { PricingPlans } from "@/components/marketing/pricing/pricing-plans";
import { UsageSection } from "@/components/marketing/pricing/usage-section";
import { pricingFaq } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Pricing | Cliploom",
  description: "Cliploom plans, monthly credits and what each step of making a short-form video costs.",
};

export default function PricingPage() {
  return (
    <main>
      <PricingPlans />
      <UsageSection />
      <FAQ items={pricingFaq} />
    </main>
  );
}
