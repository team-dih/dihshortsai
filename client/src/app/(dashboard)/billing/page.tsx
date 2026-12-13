import { PageHeading } from "@/components/dashboard/page-heading";
import { PlanTable } from "@/components/dashboard/plan-table";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export default function BillingPage() {
  return (
    <>
      <PageHeading title="Billing" description="Your plan and what each plan includes." />
      <Card framed className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <p className="flex items-center gap-2 text-sm font-medium">Free plan <Badge variant="outline">Current</Badge></p>
          <p className="max-w-xl text-[13px] text-pretty text-muted-foreground">
            Paid plans are not available yet. You can keep creating and editing projects in this browser.
          </p>
        </div>
      </Card>
      <PlanTable />
    </>
  );
}
