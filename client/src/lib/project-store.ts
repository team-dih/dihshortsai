"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { templates, type TemplateId } from "@/lib/templates";
import type { VideoProject } from "@/types/fake_text";

export const projectStorageKey = "shorts-studio-projects";

type ProjectRecord = {
  templateId: TemplateId;
  project: VideoProject;
};

type ProjectStore = {
  projects: ProjectRecord[];
  createProject: (templateId: TemplateId) => string;
  updateProject: (id: string, update: (project: VideoProject) => VideoProject) => void;
  duplicateProject: (id: string) => void;
  deleteProject: (id: string) => void;
};

export const useProjectStore = create<ProjectStore>()(
  persist(
    (set, get) => ({
      projects: [],
      createProject: (templateId) => {
        const project = templates[templateId].createProject();
        set(({ projects }) => ({ projects: [{ templateId, project }, ...projects] }));
        return project.id;
      },
      updateProject: (id, update) =>
        set(({ projects }) => ({
          projects: projects.map((record) =>
            record.project.id === id ? { ...record, project: update(record.project) } : record,
          ),
        })),
      duplicateProject: (id) => {
        const original = get().projects.find(({ project }) => project.id === id);
        if (!original) return;

        const project = structuredClone(original.project);
        project.id = crypto.randomUUID();
        project.name = `${project.name.trim() || "Untitled project"} (copy)`;
        set(({ projects }) => ({ projects: [{ ...original, project }, ...projects] }));
      },
      deleteProject: (id) =>
        set(({ projects }) => ({ projects: projects.filter(({ project }) => project.id !== id) })),
    }),
    {
      name: projectStorageKey,
      storage: createJSONStorage(() => ({
        getItem: (key) => localStorage.getItem(key),
        setItem: (key, value) => localStorage.setItem(key, value),
        removeItem: (key) => localStorage.removeItem(key),
      })),
      partialize: ({ projects }) => ({ projects }),
      skipHydration: true,
    },
  ),
);

let ready = false;
let hydration: Promise<void> | undefined;
const hydrationListeners = new Set<() => void>();

function subscribeToProjectHydration(listener: () => void) {
  hydrationListeners.add(listener);
  hydration ??= Promise.resolve(useProjectStore.persist.rehydrate()).finally(() => {
    ready = true;
    hydrationListeners.forEach((notify) => notify());
  });
  return () => hydrationListeners.delete(listener);
}

export function useProjectsReady() {
  return useSyncExternalStore(subscribeToProjectHydration, () => ready, () => false);
}

let peeked: { raw: string | null; templates: Map<string, TemplateId> } | undefined;

/** The template of a saved project, read straight from storage so it is known before the store hydrates. */
function storedTemplateId(projectId: string): TemplateId | null {
  const raw = localStorage.getItem(projectStorageKey);
  if (peeked?.raw !== raw) {
    const templateIds = new Map<string, TemplateId>();
    try {
      const records: ProjectRecord[] = JSON.parse(raw ?? "{}")?.state?.projects ?? [];
      for (const record of records) if (record.templateId in templates) templateIds.set(record.project.id, record.templateId);
    } catch { /* unreadable storage: the template stays unknown */ }
    peeked = { raw, templates: templateIds };
  }
  return peeked.templates.get(projectId) ?? null;
}

/** The template of the project open in the editor (/editor/[projectId]); null on the server and while unknown. */
export function useEditorTemplateId() {
  return useSyncExternalStore(subscribeToProjectHydration, () => {
    const projectId = decodeURIComponent(location.pathname.split("/")[2] ?? "");
    return projectId ? storedTemplateId(projectId) : null;
  }, () => null);
}
