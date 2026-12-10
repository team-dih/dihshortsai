import Link from "next/link";

import { SectionHeading } from "@/components/dashboard/page-heading";
import { TemplateStrip } from "@/components/dashboard/template-strip";
import { Button } from "@/components/ui/button";

export function StartNew() {
  return (
    <section aria-labelledby="start-new" className="space-y-3">
      <SectionHeading
        id="start-new"
        title="Start something new"
        action={<Button variant="ghost" size="sm" className="-me-2.5" render={<Link href="/templates" />}>All templates</Button>}
      />
      <TemplateStrip />
    </section>
  );
}
