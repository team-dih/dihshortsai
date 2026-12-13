"use client";

import { FolderOpen } from "lucide-react";
import Link from "next/link";

import { SectionHeading } from "@/components/dashboard/page-heading";
import { NoMatchingProjects, ProjectFilterTabs, useProjectFilter } from "@/components/dashboard/project-filter";
import { ProjectRow, ProjectRowsSkeleton } from "@/components/dashboard/project-row";
import { useStartProject } from "@/components/dashboard/use-start-project";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { useProjectsReady, useProjectStore } from "@/lib/project-store";

const LIMIT = 6;

export function RecentProjects() {
  const ready = useProjectsReady();
  const projects = useProjectStore((s) => s.projects);
  const { filter, setFilter, tabs, matching } = useProjectFilter(projects);

  return (
    <section aria-labelledby="recent-projects" className="space-y-3">
      <SectionHeading
        id="recent-projects"
        title="Recent projects"
        action={<Link href="/projects" className={buttonVariants({ variant: "ghost", size: "sm", className: "-me-2.5" })}>Manage projects</Link>}
      />

      {ready && projects.length > 0 && <ProjectFilterTabs filter={filter} setFilter={setFilter} tabs={tabs} />}

      <Card framed className="overflow-hidden">
        {!ready ? (
          <ul aria-busy="true" aria-label="Loading projects" className="divide-y"><ProjectRowsSkeleton /></ul>
        ) : projects.length === 0 ? (
          <NoProjects />
        ) : matching.length === 0 ? (
          <NoMatchingProjects filter={filter} />
        ) : (
          <>
            <ul className="divide-y">
              {matching.slice(0, LIMIT).map((record) => <ProjectRow key={record.project.id} record={record} />)}
            </ul>
            {matching.length > LIMIT && (
              <Link href="/projects" className="block border-t px-5 py-3 text-[13px] text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground">
                {matching.length - LIMIT} more in My Projects
              </Link>
            )}
          </>
        )}
      </Card>
    </section>
  );
}

function NoProjects() {
  const { start, starting, ready } = useStartProject();
  return (
    <Empty className="py-12 md:py-14">
      <EmptyHeader>
        <EmptyMedia variant="icon"><FolderOpen aria-hidden="true" /></EmptyMedia>
        <EmptyTitle className="text-base font-semibold">No projects yet</EmptyTitle>
        <EmptyDescription>Projects you create are saved in this browser and listed here.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button disabled={!ready || Boolean(starting)} onClick={() => start("fake-text")}>
          {starting ? "Opening…" : "Start a Fake Text"}
        </Button>
      </EmptyContent>
    </Empty>
  );
}
