"use client";

import { Play } from "lucide-react";
import { Suspense, type ReactNode } from "react";

import { AppSidebar, type SidebarSection } from "@/components/app-sidebar";
import { QuickstartFooter, QuickstartHeader } from "./quickstart";

import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCredits } from "@/lib/pricing";
import { Button } from "@/components/ui/button";

export function PreviewSkeleton() {
  return (
    <div role="status" aria-label="Loading video preview" className="absolute inset-0">
      <div aria-hidden="true" className="mx-auto mt-[14%] grid w-[86%] gap-2 rounded-xl bg-background/60 px-3 py-3">
        <Skeleton className="mx-auto size-7 rounded-full" />
        <Skeleton className="mx-auto h-2.5 w-20" />
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="ml-auto h-5 w-1/2" />
      </div>
      <div className="absolute inset-x-2 bottom-2 flex items-center gap-2">
        <Button variant="ghost" size="icon-sm" disabled aria-label="Play video"><Play aria-hidden="true" /></Button>
        <Skeleton aria-hidden="true" className="h-1.5 flex-1" />
      </div>
    </div>
  );
}

type EditorLayoutProps = {
  name: string;
  onRename: (name: string) => void;
  sections: readonly SidebarSection[];
  activeItem: string;
  onSelect: (id: string) => void;
  heading: string;
  description?: string;
  sectionAction?: ReactNode;
  preview: ReactNode;
  action: ReactNode;
  status: string;
  /** What exporting the video costs. */
  exportCredits?: number;
  projectPending?: boolean;
  children: ReactNode;
};

export function EditorLayout({
  name, onRename, sections, activeItem, onSelect, heading, description, sectionAction, preview, action, status, exportCredits, projectPending, children,
}: EditorLayoutProps) {
  const guide = { sections, activeItem, onSelect };
  return (
    <AppSidebar dashboardHref="/projects" title="Cliploom" sections={sections} pending={projectPending && sections.length === 0} activeItem={activeItem} onSelect={onSelect}>
      <header className="sticky top-0 z-10 mx-auto w-full max-w-6xl bg-background px-4 sm:px-8 xl:px-12">
        <div className="flex min-h-16 items-center gap-3 border-b border-border/60">
          {projectPending ? <Skeleton role="status" aria-label="Loading project name" className="ml-2 h-5 w-36" /> : <Input
            aria-label="Project name"
            placeholder="Untitled project"
            className="h-9 min-w-0 max-w-72 border-transparent bg-transparent px-2 font-medium shadow-none before:shadow-none not-has-disabled:not-has-focus-visible:not-has-aria-invalid:before:shadow-none hover:border-input focus-visible:bg-card dark:bg-transparent"
            value={name}
            onChange={(event) => onRename(event.target.value)}
            onBlur={() => {
              const cleanName = name.trim();
              if (cleanName !== name) onRename(cleanName);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
          />}
          {action}
        </div>
      </header>
      <div className="mx-auto grid w-full max-w-6xl items-start gap-10 px-4 pt-7 pb-12 sm:px-8 sm:pt-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,min(34%,38dvh))] xl:gap-12 xl:px-12">
        <section aria-labelledby="editor-section" className="grid min-w-0 gap-5">
          {!projectPending && <Suspense><QuickstartHeader {...guide} /></Suspense>}
          <header className="grid gap-1">
            <div className="flex min-h-7 items-center justify-between gap-3">
              {heading ? <h1 id="editor-section" className="text-xl font-semibold tracking-tight">{heading}</h1>
                : <Skeleton role="status" aria-label="Loading editor" className="h-6 w-32" />}
              {sectionAction}
            </div>
            {description && <p className="text-sm leading-5 text-muted-foreground">{description}</p>}
          </header>
          {children}
          {!projectPending && <Suspense><QuickstartFooter {...guide} /></Suspense>}
        </section>
        <section aria-labelledby="preview-heading" className="mx-auto grid w-full min-w-0 max-w-sm gap-5 lg:sticky lg:top-24">
          <header className="grid gap-1">
            <h2 id="preview-heading" className="text-lg leading-7 font-medium">Preview</h2>
            <span className="text-xs leading-5 text-muted-foreground">1080 × 1920{exportCredits !== undefined && ` · Export uses ${formatCredits(exportCredits)}`}</span>
          </header>
          <div className="relative flex aspect-[9/16] w-full flex-col items-center justify-center overflow-hidden rounded-xl bg-card text-center ring-1 ring-border">
            {preview}
          </div>
          {status && <p role="status" className="text-sm text-muted-foreground">{status}</p>}
        </section>
      </div>
    </AppSidebar>
  );
}
