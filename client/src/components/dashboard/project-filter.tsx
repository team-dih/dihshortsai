"use client";

import { useState } from "react";

import type { ProjectRecord } from "@/components/dashboard/project-row";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";
import { templates, type TemplateId } from "@/lib/templates";

export type ProjectFilter = "all" | TemplateId;

/** Filter state for a project list: one tab for all projects, one per template, each with a count. */
export function useProjectFilter(projects: ProjectRecord[]) {
  const [filter, setFilter] = useState<ProjectFilter>("all");
  const tabs: { id: ProjectFilter; label: string; count: number }[] = [
    { id: "all", label: "All", count: projects.length },
    ...(Object.keys(templates) as TemplateId[]).map((id) => ({
      id,
      label: templates[id].name,
      count: projects.filter((p) => p.templateId === id).length,
    })),
  ];
  const matching = projects.filter((p) => filter === "all" || p.templateId === filter);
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
