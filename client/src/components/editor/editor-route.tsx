"use client";

import Link from "next/link";
import { Film, GripVertical, Plus, Settings2, Trash2 } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { editorSections, FakeTextEditor } from "@/components/editor/fake-text-editor";
import { EditorLayout, PreviewSkeleton } from "./editor-layout";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useProjectsReady, useProjectStore } from "@/lib/project-store";
import type { TemplateId } from "@/lib/templates";
import type { BackgroundClip } from "@/types/fake_text";

import { ChoiceEditor } from "./choice-editor";

const editors = { "fake-text": FakeTextEditor, "would-you-rather": ChoiceEditor } satisfies Record<TemplateId, typeof FakeTextEditor>;

export function EditorLoading() {
  return (
    <EditorLayout name="" onRename={() => {}} sections={editorSections} activeItem="conversation"
      onSelect={() => {}} heading="Conversation" status="" projectPending
      action={<Button size="lg" disabled className="ml-auto"><Film aria-hidden="true" /> Generate Video</Button>}
      preview={<PreviewSkeleton />}>
      <div role="status" aria-label="Loading saved conversation" className="grid gap-3">
        {[0, 1].map(row => (
          <Card size="sm" key={row} className="gap-0 bg-background/40 py-0">
            <CardContent className="grid gap-2 px-2 py-1.5">
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon-sm" disabled aria-label="Reorder message"><GripVertical aria-hidden="true" /></Button>
                <Skeleton aria-hidden="true" className="h-3.5 w-20" />
                <Button variant="ghost" size="icon-sm" disabled className="ml-auto" aria-label="Message settings"><Settings2 aria-hidden="true" /></Button>
                <Button variant="ghost" size="icon-sm" disabled aria-label="Remove message"><Trash2 aria-hidden="true" /></Button>
              </div>
              <Skeleton aria-hidden="true" className={row ? "mb-2 h-4 w-1/2" : "mb-2 h-4 w-2/3"} />
            </CardContent>
          </Card>
        ))}
        <Button variant="outline" disabled className="justify-self-start"><Plus aria-hidden="true" /> Add message</Button>
      </div>
    </EditorLayout>
  );
}

export function EditorRoute({ backgroundList }: { backgroundList: Promise<BackgroundClip[]> }) {
  const { projectId } = useParams<{ projectId: string }>();
  const ready = useProjectsReady();
  const record = useProjectStore((state) => state.projects.find(({ project }) => project.id === projectId));
  const updateProject = useProjectStore((state) => state.updateProject);
  const [library, setLibrary] = useState<{ clips: BackgroundClip[]; failed?: boolean }>();
  useEffect(() => {
    let active = true;
    void backgroundList.then(
      clips => { if (active) setLibrary({ clips }); },
      () => { if (active) setLibrary({ clips: [], failed: true }); },
    );
    return () => { active = false; };
  }, [backgroundList]);

  if (!ready) return <EditorLoading />;

  if (!record) {
    return (
      <main className="grid min-h-dvh w-full place-items-center p-6">
        <Card className="w-full max-w-md bg-sidebar">
          <CardHeader>
            <CardTitle>Project unavailable</CardTitle>
            <CardDescription>This project is missing from this browser’s saved projects.</CardDescription>
          </CardHeader>
          <CardFooter>
            <Link href="/projects" className={buttonVariants()}>Back to My Projects</Link>
          </CardFooter>
        </Card>
      </main>
    );
  }

  const Editor = editors[record.templateId];
  return <Editor key={projectId} project={record.project} backgrounds={library?.clips} backgroundListFailed={library?.failed}
    update={(update) => updateProject(projectId, update)} />;
}
