"use client";

import { useState, useSyncExternalStore } from "react";

import { plural } from "@/components/dashboard/project-row";
import { useStartProject } from "@/components/dashboard/use-start-project";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { projectStorageKey, useProjectsReady, useProjectStore } from "@/lib/project-store";

function greeting(hour: number) {
  if (hour < 5) return "Up late";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

const noop = () => () => {};

function useGreeting() {
  return useSyncExternalStore(noop, () => greeting(new Date().getHours()), () => "Welcome back");
}

/** Overview title, a one-sentence summary of the workspace, and a quick way to start a named Fake Text. */
export function OverviewHeader() {
  const hello = useGreeting();

  return (
    <header className="flex flex-col gap-6 border-b pb-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0 space-y-2">
        <h1 className="text-[2.125rem] leading-[1.1] font-semibold tracking-tighter">{hello}</h1>
        <Summary />
      </div>
      <QuickStart />
    </header>
  );
}

const emptySummary = "Write a conversation, give each side a voice and export a vertical video for Shorts, Reels and TikTok.";
// A missing key confirms an empty workspace without parsing saved projects before paint.
// If storage is unavailable, leave the skeleton in place until the store is ready.
const checkWorkspace = `try{if(!(${JSON.stringify(projectStorageKey)} in localStorage))document.documentElement.dataset.emptyWorkspace=""}catch{}`;

function Summary() {
  const ready = useProjectsReady();
  const projects = useProjectStore((s) => s.projects);
  if (!ready || !projects.length) return (
    <div className="relative max-w-xl text-[15px] text-pretty text-muted-foreground">
      <p className={ready ? undefined : "invisible in-data-empty-workspace:visible"}>{emptySummary}</p>
      {!ready && <>
        <Skeleton className="absolute top-0 left-0 h-5 w-72 max-w-full in-data-empty-workspace:hidden" />
        {/* Runs from the server HTML only; typed as inert on the client, where React warns about scripts it cannot execute. */}
        <script
          type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: checkWorkspace }}
        />
      </>}
    </div>
  );

  let messages = 0;
  let voiced = 0;
  for (const { project } of projects) {
    messages += project.messages.length;
    for (const message of project.messages) if (message.audio) voiced++;
  }

  return (
    <p className="max-w-xl text-[15px] text-pretty text-muted-foreground">
      You have <span className="font-medium text-foreground tabular-nums">{plural(projects.length, "project")}</span>
      {messages > 0 && <> with <span className="font-medium text-foreground tabular-nums">{plural(messages, "message")}</span>, {voiced.toLocaleString()} of them voiced</>}.
    </p>
  );
}

function QuickStart() {
  const { start, starting, ready } = useStartProject();
  const [name, setName] = useState("");

  return (
    <form
      className="flex w-full flex-col gap-1.5 lg:w-auto"
      onSubmit={(event) => {
        event.preventDefault();
        start("fake-text", name || "Untitled Fake Text");
      }}
    >
      <label htmlFor="story-name" className="text-[13px] font-medium text-muted-foreground">Start a Fake Text</label>
      <div className="flex gap-2">
        <Input
          id="story-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          size="lg"
          placeholder="Name your story"
          className="min-w-0 flex-1 lg:w-64"
          autoComplete="off"
        />
        <Button type="submit" size="lg" disabled={!ready || Boolean(starting)}>
          {starting === "fake-text" ? "Opening…" : "Start"}
        </Button>
      </div>
    </form>
  );
}
