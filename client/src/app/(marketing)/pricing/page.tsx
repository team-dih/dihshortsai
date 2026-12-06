import type { Metadata } from "next";

import { FAQ } from "@/components/marketing/faq";
import { Footer } from "@/components/marketing/footer";
import { Navbar } from "@/components/marketing/navbar";
import { PricingPlans } from "@/components/marketing/pricing/pricing-plans";
import { UsageSection } from "@/components/marketing/pricing/usage-section";
import { pricingFaq } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Pricing | Cliploom",
  description: "Cliploom plans, monthly credits and what each step of making a short-form video costs.",
};

export default function PricingPage() {
  return (
    <>
      <Navbar />
      <main>
        <PricingPlans />
        <UsageSection />
        <FAQ items={pricingFaq} />
      </main>
      <Footer />
    </>
  );
}
