"use client";

import { FolderOpen } from "lucide-react";
import Link from "next/link";

import { ProjectList } from "@/components/dashboard/project-list";
import { buttonVariants } from "@/components/ui/button";

import { SectionHeader } from "./widget";

export function RecentProjects() {
  return (
    <section aria-labelledby="recent-projects" className="space-y-5">
      <SectionHeader
        eyebrow="Library"
        icon={FolderOpen}
        title={<span id="recent-projects">Recent projects</span>}
        action={<Link href="/projects" className={buttonVariants({ variant: "outline", className: "rounded-full" })}>View all</Link>}
      />
      <ProjectList limit={4} />
    </section>
  );
}
