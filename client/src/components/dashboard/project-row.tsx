"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { templateIcons } from "@/components/dashboard/use-start-project";
import { Skeleton } from "@/components/ui/skeleton";
import { projectSteps, type ProgressStep } from "@/lib/project-progress";
import { editorHref, templates, type TemplateId } from "@/lib/templates";
import { cn } from "@/lib/utils";
import type { VideoProject } from "@/types/fake_text";

export type ProjectRecord = { templateId: TemplateId; project: VideoProject };

export function projectTitle(project: VideoProject) {
  return project.name.trim() || "Untitled project";
}

/** What the project holds so far, in the template's own unit. */
export function projectDetail(templateId: TemplateId, project: VideoProject) {
  if (templateId === "would-you-rather") return plural(project.rounds?.length ?? 0, "round");
  if (templateId === "reddit-stories" || templateId === "story") {
    const words = project.reddit?.story.trim().split(/\s+/).filter(Boolean).length ?? 0;
    return words ? plural(words, "story word") : "No story yet";
  }
  if (templateId === "top-5") {
    const list = project.topList;
    return list ? `${list.items.slice(0, list.count).filter(item => item.video).length} of ${list.count} clips` : "No clips yet";
  }
  if (templateId === "split-screen") return project.captions?.video ? (project.captions.words.length ? plural(project.captions.words.length, "captioned word") : "No captions yet") : "No clip yet";
  if (templateId === "auto-captions") return project.captions?.video ? plural(project.captions.words.length, "captioned word") : "No video yet";
  return plural(project.messages.length, "message");
}

export function plural(n: number, word: string) {
  return `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;
}

/** The template's icon on a quiet square: the one visual marker a project gets in lists. */
export function TemplateGlyph({ templateId, className }: { templateId: TemplateId; className?: string }) {
  const Icon = templateIcons[templateId];
  return (
    <span className={cn("grid size-8 shrink-0 place-items-center rounded-md border bg-muted text-muted-foreground", className)}>
      <Icon className="size-4" aria-hidden="true" />
    </span>
  );
}

/** Steps done out of total, as a count and a row of segments filled in brand blue. */
export function StepMeter({ steps, className }: { steps: ProgressStep[]; className?: string }) {
  const done = steps.filter((s) => s.done).length;
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="flex gap-0.5" aria-hidden="true">
        {steps.map((s) => (
          <span key={s.id} className={cn("h-1 w-2.5 rounded-full", s.done ? "bg-brand" : "bg-foreground/12")} />
        ))}
      </span>
      <span className="text-[13px] text-muted-foreground tabular-nums">
        <span className="sr-only">Steps done: </span>{done}/{steps.length}
      </span>
    </span>
  );
}

/**
 * One project in a list. The title is a stretched link, so the whole row opens the
 * editor; anything passed as `actions` sits above the link and stays clickable.
 */
export function ProjectRow({ record, actions }: { record: ProjectRecord; actions?: ReactNode }) {
  const { project, templateId } = record;
  const title = projectTitle(project);
  const detail = projectDetail(templateId, project);

  return (
    <li className="group/row relative flex min-h-14 items-center gap-3 px-4 py-2.5 transition-colors duration-150 hover:bg-accent/60 sm:gap-4 sm:px-5">
      <TemplateGlyph templateId={templateId} />
      <div className="min-w-0 flex-1">
        <Link
          href={editorHref(project.id)}
          className="block truncate text-sm font-medium outline-none after:absolute after:inset-0 focus-visible:after:rounded-[inherit] focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
        >
          {title}
        </Link>
        <p className="truncate text-[13px] text-muted-foreground md:hidden">{templates[templateId].name}, {detail.toLowerCase()}</p>
      </div>
      <span className="hidden w-36 truncate text-[13px] text-muted-foreground md:block">{templates[templateId].name}</span>
      <span className="hidden w-32 truncate text-[13px] text-muted-foreground tabular-nums lg:block">{detail}</span>
      <StepMeter steps={projectSteps(templateId, project)} className="hidden w-24 sm:inline-flex" />
      {actions ? (
        <div className="relative z-10 -my-1 shrink-0">{actions}</div>
      ) : (
        <ChevronRight className="size-4 shrink-0 text-muted-foreground/60 transition-transform duration-150 group-hover/row:translate-x-0.5" aria-hidden="true" />
      )}
    </li>
  );
}

/** Placeholder rows shown until saved projects load from the browser. */
export function ProjectRowsSkeleton({ rows = 3 }: { rows?: number }) {
  return Array.from({ length: rows }, (_, i) => (
    <li key={i} aria-hidden="true" className="flex min-h-14 items-center gap-3 px-4 py-2.5 sm:gap-4 sm:px-5">
      <Skeleton className="size-8 rounded-md" />
      <div className="flex-1"><Skeleton className="h-3.5 w-40 max-w-full" /></div>
      <Skeleton className="hidden h-3 w-24 md:block" />
      <Skeleton className="hidden h-3 w-20 sm:block" />
    </li>
  ));
}
