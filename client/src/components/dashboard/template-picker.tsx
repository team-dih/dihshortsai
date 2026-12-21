import { SectionHeading } from "@/components/dashboard/page-heading";
import { TemplateStrip } from "@/components/dashboard/template-strip";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { templates as catalog } from "@/lib/template-catalog";

/** Formats you can use now: each creates a project and opens it in the editor. */
export function TemplatePicker() {
  return (
    <section aria-labelledby="available" className="space-y-3">
      <SectionHeading id="available" title="Available now" />
      <TemplateStrip aboveFold />
    </section>
  );
}

/** Formats announced on the site that cannot be used yet. */
export function ComingSoon() {
  const upcoming = catalog.filter((t) => t.status === "coming-soon");
  return (
    <section aria-labelledby="coming-soon" className="space-y-3">
      <SectionHeading id="coming-soon" title="Coming soon" description={`${upcoming.length} more formats are in the works.`} />
      <Card framed className="overflow-hidden">
        <ul className="divide-y">
          {upcoming.map((t) => (
            <li key={t.slug} className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-baseline sm:gap-4">
              <span className="text-sm font-medium sm:w-60 sm:shrink-0">{t.name}</span>
              <span className="min-w-0 flex-1 text-[13px] text-pretty text-muted-foreground">{t.description}</span>
              <Badge variant="outline" className="self-start sm:self-auto">{t.category}</Badge>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}
