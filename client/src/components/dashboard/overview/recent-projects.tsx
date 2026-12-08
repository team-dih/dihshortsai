"use client";

import { FolderOpen } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useProjectsReady, useProjectStore } from "@/lib/project-store";
import { editorHref, templates, type TemplateId } from "@/lib/templates";
import { cn } from "@/lib/utils";
import type { VideoProject } from "@/types/fake_text";

import { templateIcons, useStartProject } from "@/components/dashboard/use-start-project";
import { SectionHeader, springy, Widget } from "./widget";

type Filter = "all" | TemplateId;

export function RecentProjects() {
  const ready = useProjectsReady();
  const projects = useProjectStore((s) => s.projects);
  const [filter, setFilter] = useState<Filter>("all");
  const tabs: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "All", count: projects.length },
    ...(Object.keys(templates) as TemplateId[]).map((id) => ({
      id,
      label: templates[id].name,
      count: projects.filter((p) => p.templateId === id).length,
    })),
  ];
  const shown = projects.filter((p) => filter === "all" || p.templateId === filter).slice(0, 8);

  return (
    <section aria-labelledby="recent-projects" className="scroll-mt-8 space-y-5">
      <SectionHeader
        eyebrow="Library"
        icon={FolderOpen}
        title={<span id="recent-projects">Every story, filed away.</span>}
        action={<Link href="/projects" className={buttonVariants({ variant: "outline", className: "rounded-full" })}>Manage projects</Link>}
      />
      <Widget className="gap-6 bg-(--panel) p-4 sm:p-6">
        {/* Segmented control with count badges (ref: Folders / Tags + counts). */}
        <div className="recess flex w-fit max-w-full overflow-x-auto rounded-2xl bg-(--panel-2) p-1" role="tablist" aria-label="Filter projects">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className="relative flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {filter === tab.id && <motion.span layoutId="library-tab" transition={springy} className="absolute inset-0 rounded-xl bg-card shadow-sm ring-1 ring-foreground/5" />}
              <span className={cn("relative", filter !== tab.id && "text-muted-foreground")}>{tab.label}</span>
              <span className="relative rounded-md bg-foreground/[0.07] px-1.5 py-0.5 text-[11px] tabular-nums">{ready ? tab.count : "–"}</span>
            </button>
          ))}
        </div>

        {!ready ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-[5/4] rounded-3xl" />)}
          </div>
        ) : shown.length ? (
          <motion.ul layout className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {shown.map(({ project, templateId }) => (
                <motion.li
                  key={project.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={springy}
                >
                  <FolderCard project={project} templateId={templateId} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        ) : (
          <EmptyFolder />
        )}
      </Widget>
    </section>
  );
}

function FolderCard({ project, templateId }: { project: VideoProject; templateId: TemplateId }) {
  const name = project.name.trim() || "Untitled project";
  const meta = templateId === "would-you-rather" ? `${project.rounds?.length ?? 0} rounds`
    : templateId === "auto-captions" ? (project.captions?.video ? `${project.captions.words.length} captioned words` : "No video yet")
    : `${project.messages.length} messages`;
  const TemplateIcon = templateIcons[templateId];
  const voiced = project.messages.some((m) => m.audio);
  return (
    <Link href={editorHref(project.id)} className="group block rounded-3xl p-2 text-center outline-none transition-colors hover:bg-foreground/[0.03] focus-visible:ring-3 focus-visible:ring-ring/50">
      <Folder>
        <Paper className="left-[14%] rotate-[-6deg]">
          <PaperContent project={project} templateId={templateId} />
        </Paper>
        <Paper className="right-[12%] rotate-[5deg] [transition-delay:60ms]">
          <span className="block h-1.5 w-3/4 rounded-full bg-[#0b1222]/15" />
          <span className="mt-1.5 block h-1.5 w-1/2 rounded-full bg-[#0b1222]/10" />
          <span className="mt-1.5 block h-1.5 w-2/3 rounded-full bg-[#0b1222]/10" />
        </Paper>
        <span className="absolute bottom-3 left-3 z-20 flex">
          <Badge className="bg-[#0a6cff] text-white">
            <TemplateIcon className="size-3" aria-hidden="true" />
          </Badge>
          {voiced && <Badge className="-ml-1.5 bg-foreground text-background"><span className="text-[8px] font-bold">AI</span></Badge>}
        </span>
      </Folder>
      <p className="mt-3 truncate text-[15px] font-medium">{name}</p>
      <p className="text-sm text-muted-foreground">{meta}</p>
    </Link>
  );
}

/** A glassy folder: back panel with a tab, papers in the middle, frosted front pocket. */
function Folder({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto aspect-[5/4] w-full">
      <span className="absolute top-[6%] left-[8%] h-[16%] w-[36%] rounded-t-xl bg-(--shell)" aria-hidden="true" />
      <span className="absolute inset-x-[4%] top-[14%] bottom-[4%] rounded-2xl bg-(--shell)" aria-hidden="true" />
      {children}
      <span className="glass absolute inset-x-[4%] top-[38%] bottom-[4%] z-10 rounded-2xl" aria-hidden="true" />
    </div>
  );
}

function Paper({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <span className={cn("absolute top-[18%] h-[56%] w-[46%] rounded-lg bg-white p-2 shadow-md ring-1 ring-black/5 transition-transform duration-500 ease-out group-hover:-translate-y-4", className)}>
      {children}
    </span>
  );
}

function PaperContent({ project, templateId }: { project: VideoProject; templateId: TemplateId }) {
  if (templateId === "auto-captions") {
    return (
      <span className="flex h-full flex-col justify-end gap-1 rounded bg-[#1f2430] p-1">
        <span className="mx-auto h-1.5 w-3/4 rounded-full bg-white" />
        <span className="mx-auto h-1.5 w-1/2 rounded-full bg-[#ffd60a]" />
      </span>
    );
  }
  if (templateId === "would-you-rather") {
    return (
      <span className="flex h-full flex-col gap-1">
        <span className="flex-1 rounded bg-[#ff5d5d]" />
        <span className="flex-1 rounded bg-[#3b82f6]" />
      </span>
    );
  }
  const lines = project.messages.filter((m) => m.text.trim()).slice(0, 3);
  const bubbles = lines.length ? lines.map((m) => ({ text: m.text, me: m.senderId === "outgoing" })) : [{ text: "hey", me: false }, { text: "…", me: true }];
  return (
    <span className="flex flex-col gap-1">
      {bubbles.map((b, i) => (
        <span key={i} className={cn("max-w-[85%] truncate rounded-md px-1 py-0.5 text-[7px] leading-tight", b.me ? "self-end bg-[#0a84ff] text-white" : "self-start bg-[#e9e9eb] text-black")}>
          {b.text}
        </span>
      ))}
    </span>
  );
}

function Badge({ className, children }: { className?: string; children: React.ReactNode }) {
  return <span className={cn("grid size-6 place-items-center rounded-full ring-2 ring-card", className)}>{children}</span>;
}

function EmptyFolder() {
  const { start, starting, ready } = useStartProject();
  return (
    <div className="flex flex-col items-center gap-4 py-6 text-center">
      <div className="group w-44">
        <Folder>
          <Paper className="left-[27%] rotate-[-3deg] opacity-80" />
        </Folder>
      </div>
      <div>
        <p className="font-semibold">Nothing filed yet</p>
        <p className="text-sm text-muted-foreground">Projects you create land here as folders.</p>
      </div>
      <button
        type="button"
        disabled={!ready || Boolean(starting)}
        onClick={() => start("fake-text")}
        className="capsule h-10 rounded-full px-5 text-sm font-semibold transition-transform hover:scale-[1.03] active:scale-95"
      >
        {starting ? "Opening…" : "Create your first story"}
      </button>
    </div>
  );
}
