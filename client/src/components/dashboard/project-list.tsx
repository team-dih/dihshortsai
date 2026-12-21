"use client";

import { Copy, Ellipsis, ExternalLink, FolderOpen, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { type RefObject, useRef, useState } from "react";

import { NoMatchingProjects, ProjectFilterTabs, useProjectFilter } from "@/components/dashboard/project-filter";
import { ProjectRow, ProjectRowsSkeleton, projectTitle } from "@/components/dashboard/project-row";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogPanel, DialogTitle,
} from "@/components/ui/dialog";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import {
  Menu, MenuPopup, MenuItem, MenuSeparator, MenuTrigger,
} from "@/components/ui/menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useProjectsReady, useProjectStore } from "@/lib/project-store";
import { editorHref } from "@/lib/templates";

/** Column labels, aligned with ProjectRow's columns and hidden where those columns are. */
function ListHeader() {
  return (
    <div aria-hidden="true" className="hidden items-center gap-4 border-b bg-muted/60 px-5 py-2 text-xs font-medium text-muted-foreground sm:flex">
      <span className="w-8" />
      <span className="flex-1">Name</span>
      <span className="hidden w-36 md:block">Template</span>
      <span className="hidden w-32 lg:block">Contents</span>
      <span className="w-24">Steps done</span>
      <span className="w-8" />
    </div>
  );
}

export function ProjectList({ limit }: { limit?: number }) {
  const ready = useProjectsReady();
  const projects = useProjectStore((state) => state.projects);
  const duplicateProject = useProjectStore((state) => state.duplicateProject);
  const deleteProject = useProjectStore((state) => state.deleteProject);
  const [action, setAction] = useState<{ type: "rename" | "delete"; projectId: string } | null>(null);
  const renameInput = useRef<HTMLInputElement>(null);
  const { filter, setFilter, tabs, matching } = useProjectFilter(projects);
  const selected = action && projects.find(({ project }) => project.id === action.projectId)?.project;

  if (!ready) return (
    <Card framed className="overflow-hidden" aria-busy="true" aria-label="Saved projects">
      <ListHeader />
      <ul className="divide-y"><ProjectRowsSkeleton rows={Math.min(limit ?? 3, 3)} /></ul>
    </Card>
  );

  if (!projects.length) {
    return (
      <Card framed>
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><FolderOpen aria-hidden="true" /></EmptyMedia>
            <EmptyTitle className="text-base font-semibold">No projects yet</EmptyTitle>
            <EmptyDescription>Choose a template to create your first project.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link href="/templates" className={buttonVariants()}>Browse templates</Link>
          </EmptyContent>
        </Empty>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <ProjectFilterTabs filter={filter} setFilter={setFilter} tabs={tabs} />
      <Card framed className="overflow-hidden">
        {matching.length > 0 ? <ListHeader /> : <NoMatchingProjects filter={filter} />}
        <ul className="divide-y">
          {matching.slice(0, limit).map((record) => {
            const { project } = record;
            const title = projectTitle(project);
            return (
              <ProjectRow
                key={project.id}
                record={record}
                actions={
                  <Menu>
                    <MenuTrigger render={<Button variant="ghost" size="icon" aria-label={`Actions for ${title}`} />}>
                      <Ellipsis aria-hidden="true" />
                    </MenuTrigger>
                    <MenuPopup align="end">
                      <MenuItem render={<Link href={editorHref(project.id)} />}>
                        <ExternalLink aria-hidden="true" /> Open
                      </MenuItem>
                      <MenuItem onClick={() => {
                        setAction({ type: "rename", projectId: project.id });
                      }}>
                        <Pencil aria-hidden="true" /> Rename
                      </MenuItem>
                      <MenuItem onClick={() => duplicateProject(project.id)}>
                        <Copy aria-hidden="true" /> Duplicate
                      </MenuItem>
                      <MenuSeparator />
                      <MenuItem variant="destructive" onClick={() => setAction({ type: "delete", projectId: project.id })}>
                        <Trash2 aria-hidden="true" /> Delete
                      </MenuItem>
                    </MenuPopup>
                  </Menu>
                }
              />
            );
          })}
        </ul>
      </Card>
      <Dialog open={Boolean(selected) && action?.type === "rename"} onOpenChange={(open) => !open && setAction(null)}>
        <DialogContent initialFocus={renameInput}>
          <DialogHeader>
            <DialogTitle>Rename project</DialogTitle>
            <DialogDescription>Give this project a new name.</DialogDescription>
          </DialogHeader>
          <RenameForm projectId={selected?.id} initialName={selected?.name ?? ""} inputRef={renameInput} onSaved={() => setAction(null)} />
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(selected) && action?.type === "delete"} onOpenChange={(open) => !open && setAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete project?</DialogTitle>
            <DialogDescription className="wrap-anywhere">
              “{selected ? projectTitle(selected) : "Untitled project"}” will be permanently removed from this browser.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button variant="destructive" onClick={() => {
              if (selected) deleteProject(selected.id);
              setAction(null);
            }}>
              Delete project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RenameForm({ projectId, initialName, inputRef, onSaved }: {
  projectId?: string;
  initialName: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onSaved: () => void;
}) {
  const [name, setName] = useState(initialName);
  const updateProject = useProjectStore((state) => state.updateProject);
  return (
    <form className="flex min-h-0 flex-col" onSubmit={(event) => {
      event.preventDefault();
      if (!projectId || !name.trim()) return;
      updateProject(projectId, (project) => ({ ...project, name: name.trim() }));
      onSaved();
    }}>
      <DialogPanel className="grid gap-2">
        <Label htmlFor="rename-project">Project name</Label>
        <Input id="rename-project" ref={inputRef} value={name} onChange={(event) => setName(event.target.value)} required />
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={!name.trim()}>Save name</Button>
      </DialogFooter>
    </form>
  );
}
