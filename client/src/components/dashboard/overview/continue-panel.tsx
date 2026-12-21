"use client";

import { Circle, CircleCheck, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { SectionHeading } from "@/components/dashboard/page-heading";
import { projectTitle, TemplateGlyph, type ProjectRecord } from "@/components/dashboard/project-row";
import { useStartProject } from "@/components/dashboard/use-start-project";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fakeTextSteps, projectSteps, type ProgressStep } from "@/lib/project-progress";
import { useProjectsReady, useProjectStore } from "@/lib/project-store";
import { editorHref, templates } from "@/lib/templates";
import { cn } from "@/lib/utils";

import { LivePreview } from "./live-preview";

/** The latest project and what is left before it can be exported, beside a live example of the output. */
export function ContinuePanel() {
  const ready = useProjectsReady();
  const latest = useProjectStore((s) => s.projects[0]);
  const [playing, setPlaying] = useState(true);

  return (
    <section aria-labelledby="continue" className="space-y-3">
      <SectionHeading id="continue" title={!ready || latest ? "Continue editing" : "Make your first short"} />
      <Card framed className="overflow-hidden lg:grid lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="flex min-w-0 flex-col p-5 sm:p-6">
          {!ready ? <ProjectSkeleton /> : latest ? <Latest record={latest} /> : <FirstProject />}
        </div>

        <div className="flex flex-col items-center gap-4 border-t bg-muted px-5 pt-7 pb-4 lg:border-t-0 lg:border-l">
          <LivePreview playing={playing} className="w-[11.5rem]" />
          <div className="flex w-full items-center justify-between gap-3">
            <span className="text-[13px] whitespace-nowrap text-muted-foreground">1080 × 1920 MP4</span>
            <Button variant="ghost" size="sm" onClick={() => setPlaying((p) => !p)} aria-pressed={!playing}>
              {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
              {playing ? "Pause" : "Play"}
            </Button>
          </div>
        </div>
      </Card>
    </section>
  );
}

function Latest({ record }: { record: ProjectRecord }) {
  const { project, templateId } = record;
  const steps = projectSteps(templateId, project);
  const done = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);

  return (
    <>
      <div className="flex items-start gap-3.5">
        <TemplateGlyph templateId={templateId} className="size-10 rounded-lg [&_svg]:size-5" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg leading-snug font-semibold">{projectTitle(project)}</p>
          <p className="text-[13px] text-muted-foreground tabular-nums">{templates[templateId].name}, {done} of {steps.length} steps done</p>
        </div>
      </div>
      <Checklist steps={steps} />
      <Footer>
        <p className="min-w-0 text-sm text-muted-foreground">
          {next ? <>Next: <span className="font-medium text-foreground">{next.label}</span></> : "Every step is done. It is ready to export."}
        </p>
        <Button size="lg" render={<Link href={editorHref(project.id)} />}>Resume</Button>
      </Footer>
    </>
  );
}

function FirstProject() {
  const { start, starting, ready } = useStartProject();
  return (
    <>
      <div className="space-y-1">
        <p className="text-lg leading-snug font-semibold">A Fake Text takes five steps</p>
        <p className="max-w-md text-sm text-pretty text-muted-foreground">Each one saves in this browser as you go, so you can stop and come back.</p>
      </div>
      <Checklist steps={fakeTextSteps.map((s) => ({ ...s, done: false }))} />
      <Footer>
        <p className="min-w-0 text-sm text-muted-foreground">It opens in the editor with an empty thread.</p>
        <Button size="lg" disabled={!ready || Boolean(starting)} onClick={() => start("fake-text")}>
          {starting ? "Opening…" : "Start a Fake Text"}
        </Button>
      </Footer>
    </>
  );
}

/** Pinned to the bottom of the panel, so it lines up with the bottom of the preview. */
function Footer({ children }: { children: React.ReactNode }) {
  return <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t pt-4">{children}</div>;
}

/** Steps in order; the first unfinished one is emphasised. */
function Checklist({ steps }: { steps: ProgressStep[] }) {
  const next = steps.findIndex((s) => !s.done);
  return (
    <ol className="mt-5 mb-6 divide-y border-t" aria-label="Steps">
      {steps.map((step, i) => (
        <li key={step.id} className="flex min-h-11 items-center gap-3 text-sm">
          {step.done
            ? <CircleCheck className="size-4 shrink-0 text-brand" aria-hidden="true" />
            : <Circle className={cn("size-4 shrink-0", i === next ? "text-foreground" : "text-muted-foreground/60")} aria-hidden="true" />}
          <span className={cn(step.done ? "text-muted-foreground line-through decoration-foreground/20" : i === next ? "font-medium" : "text-muted-foreground")}>
            {step.label}
          </span>
          <span className="sr-only">{step.done ? "(done)" : "(to do)"}</span>
        </li>
      ))}
    </ol>
  );
}

function ProjectSkeleton() {
  return (
    // In the stacked layout reserve the five checklist rows and actions above the video.
    <div aria-busy="true" aria-label="Loading your latest project" className="space-y-5 max-lg:min-h-105">
      <div className="flex items-center gap-3.5">
        <Skeleton className="size-10 rounded-lg" />
        <div className="flex-1 space-y-2"><Skeleton className="h-4 w-48" /><Skeleton className="h-3 w-32" /></div>
      </div>
      {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-4 w-56 max-w-full" />)}
    </div>
  );
}
