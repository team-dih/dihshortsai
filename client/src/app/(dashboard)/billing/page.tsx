import { BillingOverview } from "@/components/dashboard/billing-overview";
import { PageHeading } from "@/components/dashboard/page-heading";

export default function BillingPage() {
  return (
    <>
      <PageHeading title="Billing" description="Your plan, credits and usage." />
      <BillingOverview />
    </>
  );
}
