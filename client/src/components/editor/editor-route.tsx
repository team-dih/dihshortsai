"use client";

import Link from "next/link";
import { Film, GripVertical, Plus, Settings2, Trash2 } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { captionsSections, choiceSections, editorSections, redditSections, splitSections, storySections, topListSections } from "./editor-sections";
import { EditorLayout, PreviewSkeleton } from "./editor-layout";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useEditorTemplateId, useProjectsReady, useProjectStore } from "@/lib/project-store";
import type { TemplateId } from "@/lib/templates";
import type { BackgroundClip } from "@/types/fake_text";

import type { SidebarSection } from "@/components/app-sidebar";

type EditorComponent = typeof import("./fake-text-editor").FakeTextEditor;
const loadReddit = () => import("./reddit-editor").then(module => module.RedditEditor);
const loadEditor = {
  "fake-text": () => import("./fake-text-editor").then(module => module.FakeTextEditor),
  "would-you-rather": () => import("./choice-editor").then(module => module.ChoiceEditor),
  "auto-captions": () => import("./captions-editor").then(module => module.CaptionsEditor),
  "reddit-stories": loadReddit,
  story: loadReddit,
  "top-5": () => import("./top-list-editor").then(module => module.TopListEditor),
  "split-screen": () => import("./split-editor").then(module => module.SplitEditor),
} satisfies Record<TemplateId, () => Promise<EditorComponent>>;

// The editor and its dialogs share modules. Start them together once storage identifies a project.
async function loadWorkspace(templateId: TemplateId) {
  const [Editor, { PricingDialog }, { VideoReadyDialog }] = await Promise.all([
    loadEditor[templateId](),
    import("@/components/pricing-dialog"),
    import("@/components/social/video-ready-dialog"),
  ]);
  return { templateId, Editor, PricingDialog, VideoReadyDialog };
}

const loadingViews: Record<TemplateId, { sections: readonly SidebarSection[]; active: string; heading?: string; body: ReactNode }> = {
  "fake-text": { sections: editorSections, active: "conversation", heading: "Conversation", body: <MessagesSkeleton /> },
  "would-you-rather": { sections: choiceSections, active: "rounds", heading: "Rounds", body: <RoundSkeleton /> },
  "auto-captions": { sections: captionsSections, active: "", body: <PanelSkeleton /> },
  story: { sections: storySections, active: "story", heading: "Story", body: <PanelSkeleton /> },
  "reddit-stories": { sections: redditSections, active: "post", heading: "Post", body: <PanelSkeleton /> },
  "top-5": { sections: topListSections, active: "clips", heading: "Clips", body: <PanelSkeleton /> },
  "split-screen": { sections: splitSections, active: "video", heading: "Clip", body: <PanelSkeleton /> },
};

/** Shown until saved projects load. The template is read from storage, so each one gets its own skeleton. */
export function EditorLoading() {
  const templateId = useEditorTemplateId();
  const view = templateId ? loadingViews[templateId] : { sections: [], active: "", heading: undefined, body: <PanelSkeleton /> };
  return (
    <EditorLayout name="" onRename={() => {}} sections={view.sections} activeItem={view.active}
      onSelect={() => {}} heading={view.heading ?? ""} status="" projectPending
      action={<Button size="lg" disabled className="ml-auto"><Film aria-hidden="true" /> Generate Video</Button>}
      preview={<PreviewSkeleton />}>
      {view.body}
    </EditorLayout>
  );
}

function MessagesSkeleton() {
  return (
    <div role="status" aria-label="Loading saved conversation" className="grid gap-3">
      {[0, 1].map(row => (
        <Card key={row} className="gap-0 bg-card py-0 text-sm">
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
  );
}

function RoundSkeleton() {
  return (
    <div role="status" aria-label="Loading saved rounds" className="grid gap-5">
      <Card className="bg-card">
        <CardHeader className="flex items-center justify-between">
          <Skeleton aria-hidden="true" className="h-4.5 w-20" />
          <Button variant="ghost" size="icon-sm" disabled aria-label="Remove round"><Trash2 aria-hidden="true" /></Button>
        </CardHeader>
        <CardContent className="grid gap-5">
          {[0, 1].map(option => (
            <div key={option} aria-hidden="true" className="grid gap-2">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
          <div aria-hidden="true" className="grid gap-2">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-9 w-24" />
          </div>
        </CardContent>
      </Card>
      <Button variant="outline" disabled className="justify-self-start"><Plus aria-hidden="true" /> Add round</Button>
    </div>
  );
}

function PanelSkeleton() {
  return (
    <Card role="status" aria-label="Loading project" className="bg-card">
      <CardHeader><Skeleton aria-hidden="true" className="h-4.5 w-40" /></CardHeader>
      <CardContent aria-hidden="true" className="grid gap-4">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-9 w-32" />
      </CardContent>
    </Card>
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

  const templateId = record?.templateId;
  const [loaded, setLoaded] = useState<Awaited<ReturnType<typeof loadWorkspace>>>();
  const [failure, setFailure] = useState<{ templateId: TemplateId; error: unknown }>();
  useEffect(() => {
    if (!templateId) return;
    let active = true;
    loadWorkspace(templateId).then(
      workspace => { if (active) setLoaded(workspace); },
      error => { if (active) setFailure({ templateId, error }); },
    );
    return () => { active = false; };
  }, [templateId]);

  if (failure && failure.templateId === templateId) throw failure.error;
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

  if (!loaded || loaded.templateId !== record.templateId) return <EditorLoading />;
  const { Editor, PricingDialog, VideoReadyDialog } = loaded;
  return <>
    <Editor key={projectId} project={record.project} backgrounds={library?.clips} backgroundListFailed={library?.failed}
      update={(update) => updateProject(projectId, update)} />
    <VideoReadyDialog />
    <PricingDialog />
  </>;
}
