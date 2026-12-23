"use client";

import { TemplateThumb } from "@/components/dashboard/template-thumb";
import { templateIds, useStartProject } from "@/components/dashboard/use-start-project";
import { Card } from "@/components/ui/card";
import { templates } from "@/lib/templates";

/** One panel, one column per template: picking one creates a project and opens it in the editor. */
export function TemplateStrip({ aboveFold = false }: { aboveFold?: boolean }) {
  const { start, starting, ready } = useStartProject();

  // Each cell draws its own hairline into the 1px gap, so an unfinished last row stays card-coloured.
  return (
    <Card framed className="grid gap-px grid-cols-1 md:grid-cols-2 lg:grid-cols-3 overflow-hidden">
      {templateIds.map((id, index) => (
        <button
          key={id}
          type="button"
          disabled={!ready || Boolean(starting)}
          onClick={() => start(id)}
          className="flex items-center gap-5 bg-card p-4 shadow-[0_0_0_1px_var(--border)] text-left outline-none transition-colors duration-150 hover:bg-accent/60 focus-visible:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:cursor-pointer sm:p-5"
        >
          <TemplateThumb templateId={id} eager={aboveFold && index < 3} className="w-20 text-lg lg:w-24" />
          <span className="min-w-0 space-y-1">
            <span className="block text-[15px] font-medium">{starting === id ? "Opening…" : templates[id].name}</span>
            <span className="block text-[13px] leading-snug text-pretty text-muted-foreground">{templates[id].description}</span>
          </span>
        </button>
      ))}
    </Card>
  );
}
