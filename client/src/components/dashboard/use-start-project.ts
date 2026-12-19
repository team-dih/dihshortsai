"use client";

import { BookOpenText, Captions, Columns2, FileText, MessagesSquare, Rows2, Trophy, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useProjectsReady, useProjectStore } from "@/lib/project-store";
import { editorHref, templates, type TemplateId } from "@/lib/templates";
import { QUICKSTART_PARAM } from "@/components/editor/quickstart";

export const templateIds = Object.keys(templates) as TemplateId[];
export const templateIcons = { "fake-text": MessagesSquare, "would-you-rather": Columns2, "auto-captions": Captions, "reddit-stories": FileText, story: BookOpenText, "top-5": Trophy, "split-screen": Rows2 } satisfies Record<TemplateId, LucideIcon>;

/**
 * Creates a project from a template and opens it in the editor. Anyone can build a video: a plan is
 * only needed to export it or use a paid feature (see pricing-dialog.tsx).
 */
export function useStartProject() {
  const router = useRouter();
  const ready = useProjectsReady();
  const createProject = useProjectStore((state) => state.createProject);
  const updateProject = useProjectStore((state) => state.updateProject);
  const [starting, setStarting] = useState<TemplateId | null>(null);
  // Next keeps a page you leave mounted (hidden in <Activity>), state included. Effects are
  // cleaned up when it hides, so clear "starting" then: coming back finds the buttons enabled.
  useEffect(() => () => setStarting(null), []);
  return {
    ready,
    starting,
    start(id: TemplateId, name?: string) {
      if (!ready || starting) return;
      setStarting(id);
      const projectId = createProject(id);
      if (name?.trim()) updateProject(projectId, (project) => ({ ...project, name: name.trim() }));
      router.push(`${editorHref(projectId)}?${QUICKSTART_PARAM}=1`);
    },
  };
}
