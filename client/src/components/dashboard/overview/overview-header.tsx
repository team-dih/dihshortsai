"use client";

import { useState, useSyncExternalStore } from "react";

import { plural } from "@/components/dashboard/project-row";
import { useStartProject } from "@/components/dashboard/use-start-project";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useProjectsReady, useProjectStore } from "@/lib/project-store";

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
        <h1 className="text-[2.125rem] leading-[1.1] font-semibold tracking-[-0.025em]">{hello}</h1>
        <Summary />
      </div>
      <QuickStart />
    </header>
  );
}

function Summary() {
  const ready = useProjectsReady();
  const projects = useProjectStore((s) => s.projects);
  if (!ready) return <Skeleton className="h-5 w-72 max-w-full" />;

  const messages = projects.reduce((n, { project }) => n + project.messages.length, 0);
  const voiced = projects.reduce((n, { project }) => n + project.messages.filter((m) => m.audio).length, 0);

  return (
    <p className="max-w-xl text-[15px] text-pretty text-muted-foreground">
      {projects.length === 0
        ? "Write a conversation, give each side a voice and export a vertical video for Shorts, Reels and TikTok."
        : <>
            You have <span className="font-medium text-foreground tabular-nums">{plural(projects.length, "project")}</span>
            {messages > 0 && <> with <span className="font-medium text-foreground tabular-nums">{plural(messages, "message")}</span>, {voiced.toLocaleString()} of them voiced</>}.
          </>}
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
