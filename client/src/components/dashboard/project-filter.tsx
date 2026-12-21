"use client";

import { useMemo, useState } from "react";

import type { ProjectRecord } from "@/components/dashboard/project-row";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { templates, type TemplateId } from "@/lib/templates";

export type ProjectFilter = "all" | TemplateId;

/** Filter state for a project list: one tab for all projects, one per template, each with a count. */
export function useProjectFilter(projects: ProjectRecord[]) {
  const [filter, setFilter] = useState<ProjectFilter>("all");
  const tabs = useMemo(() => {
    const counts = new Map<TemplateId, number>();
    for (const { templateId } of projects) {
      counts.set(templateId, (counts.get(templateId) ?? 0) + 1);
    }
    return [
      { id: "all" as const, label: "All", count: projects.length },
      ...(Object.keys(templates) as TemplateId[]).map((id) => ({
        id, label: templates[id].name, count: counts.get(id) ?? 0,
      })),
    ];
  }, [projects]);
  const matching = filter === "all" ? projects : projects.filter((p) => p.templateId === filter);
  return { filter, setFilter, tabs, matching };
}

export function ProjectFilterTabs({ filter, setFilter, tabs }: Pick<ReturnType<typeof useProjectFilter>, "filter" | "setFilter" | "tabs">) {
  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <SegmentedControl role="radiogroup" aria-label="Filter projects by template">
        {tabs.map((tab) => (
          <SegmentedControlItem
            key={tab.id}
            role="radio"
            aria-checked={filter === tab.id}
            data-checked={filter === tab.id ? "" : undefined}
            onClick={() => setFilter(tab.id)}
          >
            {tab.label}
            <span className="text-xs text-muted-foreground tabular-nums">{tab.count}</span>
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </div>
  );
}

/** Shown in place of the rows when the chosen template has no projects. */
export function NoMatchingProjects({ filter }: { filter: ProjectFilter }) {
  return (
    <p className="px-5 py-10 text-center text-sm text-muted-foreground">
      {filter === "all" ? "No projects yet." : `No ${templates[filter].name} projects yet.`}
    </p>
  );
}
