"use client";

import { ArrowDown, ArrowRight, Columns2, LayoutGrid, LayoutDashboard, Link2, Plus, Send } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { formatUsd, plans, videoCredits, videoEstimates } from "@/lib/pricing";
import { fakeTextSteps, projectSteps } from "@/lib/project-progress";
import { useProjectsReady, useProjectStore } from "@/lib/project-store";
import { editorHref, templates } from "@/lib/templates";
import { cn } from "@/lib/utils";

import { useStartProject } from "./hero";
import { Eyebrow, SectionHeader, springy, Waveform, Widget } from "./widget";

export function StudioWidgets() {
  return (
    <section aria-labelledby="studio" className="scroll-mt-8 space-y-5">
      <SectionHeader eyebrow="Your studio" icon={LayoutDashboard} title={<span id="studio">Pick up right where you left off.</span>} />
      <div className="grid gap-4 md:grid-cols-12">
        <ContinueWidget />
        <QuickActions />
        <KitTray />
        <CreditsWidget />
      </div>
    </section>
  );
}

const avatarTint = ["from-[#7cc4ff] to-[#2f8bff]", "from-[#a99bff] to-[#6a5cff]"];

/** Glass card with the cast's name tabs peeking over its top edge (ref: Lara / Michael / Leila tabs). */
function ContinueWidget() {
  const ready = useProjectsReady();
  const projects = useProjectStore((s) => s.projects);
  const { start, starting } = useStartProject();
  const latest = projects[0];
  const className = "grain overflow-hidden bg-(--panel) md:col-span-7";

  if (!ready) {
    return (
      <Widget className={cn(className, "gap-4 p-7")} aria-busy="true">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-28 w-full rounded-3xl" />
      </Widget>
    );
  }

  const steps = latest ? projectSteps(latest.templateId, latest.project) : fakeTextSteps.map((s) => ({ ...s, done: false }));
  const done = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  const tabs = latest ? latest.project.participants.map((p) => p.displayName) : ["Maya", "You"];
  const title = latest ? latest.project.name.trim() || "Untitled project" : "Your first short";
  const action = "capsule inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-sm font-semibold transition-transform hover:scale-[1.03] active:scale-95";

  return (
    <Widget className={cn(className, "min-h-80 p-6 sm:p-7")}>
      {/* Colour behind the glass so the frost has something to blur. */}
      <div aria-hidden="true" className="absolute top-16 left-10 size-48 rounded-full bg-[#2f8bff]/45 blur-3xl" />
      <div aria-hidden="true" className="absolute right-10 bottom-0 size-40 rounded-full bg-[#7c5cff]/30 blur-3xl" />

      <div className="relative flex h-full flex-col gap-6">
        <Eyebrow>{latest ? "Continue editing" : "Your first video"}</Eyebrow>

        <div className="relative mt-6 flex-1">
          <div className="absolute -top-7 left-5 flex">
            {tabs.map((name, i) => (
              <motion.span
                key={`${name}-${i}`}
                initial={{ y: 14, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ ...springy, delay: 0.2 + i * 0.08 }}
                className={cn("glass flex items-center gap-1.5 rounded-t-2xl rounded-b-md py-1.5 pr-4 pl-1.5 text-xs font-medium", i > 0 && "-ml-2")}
                style={{ zIndex: tabs.length - i }}
              >
                <span className={cn("grid size-5 place-items-center rounded-full bg-gradient-to-b text-[10px] font-semibold text-white", avatarTint[i % 2])}>
                  {name.trim()[0]?.toUpperCase() ?? "?"}
                </span>
                {name}
              </motion.span>
            ))}
          </div>

          <div className="glass relative z-10 flex flex-col gap-5 rounded-[1.75rem] p-5">
            <div className="flex items-center gap-4">
              <span className="capsule grid size-14 shrink-0 place-items-center rounded-2xl">
                {latest?.templateId === "would-you-rather" ? <Columns2 className="size-6" aria-hidden="true" /> : <Send className="size-6" aria-hidden="true" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xl font-semibold tracking-tight">{title}</p>
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Link2 className="size-3.5" aria-hidden="true" />
                  {latest ? `${templates[latest.templateId].name} · ${done} of ${steps.length} steps` : "Five steps to post"}
                </p>
              </div>
            </div>

            <div className="flex gap-1.5" role="img" aria-label={`${done} of ${steps.length} steps done`}>
              {steps.map((s, i) => (
                <span key={s.id} className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/10" title={s.label}>
                  <motion.span
                    className="block h-full rounded-full bg-primary"
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: s.done ? 1 : 0 }}
                    viewport={{ once: true }}
                    style={{ originX: 0 }}
                    transition={{ duration: 0.6, delay: 0.3 + i * 0.12 }}
                  />
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">
                {next ? <><span className="text-muted-foreground">Next up · </span><span className="font-medium">{next.label}</span></> : <span className="font-medium">Ready to export</span>}
              </p>
              {latest ? (
                <Link href={editorHref(latest.project.id)} className={action}>
                  Resume <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              ) : (
                <button type="button" disabled={Boolean(starting)} onClick={() => start("fake-text")} className={action}>
                  {starting ? "Opening…" : "Start a Fake Text"} <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </Widget>
  );
}

/** Staggered glossy action pills (ref: Send / Swap / Receive). */
function QuickActions() {
  const { start, starting, ready } = useStartProject();
  const reduce = useReducedMotion();
  const actions = [
    { label: "Fake Text", icon: Send, c: "#1f8fff", offset: "ml-auto mr-6", run: () => start("fake-text") },
    { label: "Would You Rather", icon: Columns2, c: "#8b5cf6", offset: "mr-auto ml-2", run: () => start("would-you-rather") },
    { label: "Templates", icon: LayoutGrid, c: "#22b8a0", offset: "ml-auto", href: "/templates" },
  ];

  return (
    <Widget delay={0.06} className="grain gap-3 bg-(--shell) p-5 md:col-span-5">
      <Eyebrow className="mb-1 px-1">Quick start</Eyebrow>
      {actions.map(({ label, icon: Icon, c, offset, run, href }, i) => {
        const inner = (
          <>
            <span className="capsule grid h-12 w-16 place-items-center rounded-full" style={{ ["--c" as string]: c }}>
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span className="pr-5 text-[17px] font-medium tracking-tight">{label}</span>
          </>
        );
        const className = "flex w-fit items-center gap-3.5 rounded-full bg-(--panel) p-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
        return (
          <motion.div
            key={label}
            className={offset}
            initial={reduce ? false : { opacity: 0, x: 24, scale: 0.9 }}
            whileInView={{ opacity: 1, x: 0, scale: 1 }}
            viewport={{ once: true }}
            whileHover={reduce ? undefined : { scale: 1.04 }}
            whileTap={reduce ? undefined : { scale: 0.95 }}
            transition={{ ...springy, delay: 0.1 + i * 0.08 }}
          >
            {href ? (
              <Link href={href} className={className}>{inner}</Link>
            ) : (
              <button type="button" disabled={!ready || Boolean(starting)} onClick={run} className={cn(className, "disabled:opacity-70")}>{inner}</button>
            )}
          </motion.div>
        );
      })}
      <a href="#how-it-works" aria-label="See how it works" className="glass mt-auto ml-auto grid size-12 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <ArrowDown className="size-5" aria-hidden="true" />
      </a>
    </Widget>
  );
}

/** A glossy tray of overlapping cards with an empty "+" slot (ref: macOS-style shelf). */
function KitTray() {
  const projects = useProjectStore((s) => s.projects);
  const { start, starting, ready } = useStartProject();
  const lines = projects[0]?.project.messages.filter((m) => m.text.trim()).slice(0, 3).map((m) => m.text) ?? [];
  const sample = lines.length ? lines : ["be honest.", "did you read my diary", "define read"];

  return (
    <Widget delay={0.04} className="grain overflow-hidden bg-[linear-gradient(180deg,#1a0f3d_0%,#14239a_45%,#4f7dff_75%,#c9d8ff_100%)] p-6 sm:p-8 md:col-span-8">
      <div className="mb-6 text-white">
        <p className="text-[11px] font-medium tracking-[0.14em] text-white/60 uppercase">Project kit</p>
        <h3 className="text-xl font-semibold tracking-tight">Gameplay, script and voice in one tray.</h3>
      </div>
      <div className="relative flex items-center gap-4 rounded-[2rem] bg-[linear-gradient(180deg,#ffffff,#e8ecf6)] p-3 shadow-[inset_0_2px_0_#fff,inset_0_-2px_6px_#0b122214,0_30px_60px_-30px_#0b1222aa] ring-1 ring-white/70">
        <div className="group flex min-w-0 flex-1 items-center overflow-hidden pl-1">
          <TrayCard className="overflow-hidden bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/backgrounds/bg1.mp4.webp" alt="" className="size-full object-cover" />
          </TrayCard>
          <TrayCard className="-ml-14 bg-white p-3 text-[11px] leading-snug text-[#0b1222] group-hover:ml-2">
            {sample.map((t, i) => <p key={i} className={cn("truncate", i > 0 && "text-[#0b1222]/55")}>{t}</p>)}
          </TrayCard>
          <TrayCard className="-ml-14 overflow-hidden bg-black group-hover:ml-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/demos/faketext.webp" alt="" className="size-full object-cover" />
          </TrayCard>
          <TrayCard className="-ml-14 flex flex-col items-center justify-between gap-2 bg-[linear-gradient(180deg,#ffffff,#eef1f7)] p-3 group-hover:ml-2">
            <span className="grid aspect-square w-full place-items-center rounded-full bg-white shadow-[0_6px_14px_-6px_#0b122233,inset_0_0_0_1px_#0b12220d]">
              <Waveform bars={11} className="h-8 text-[#0b1222]/70" />
            </span>
            <span className="h-2.5 w-full overflow-hidden rounded-full bg-[#0b1222]/10 shadow-inner">
              <motion.span
                className="block h-full rounded-full bg-gradient-to-b from-[#7cb6ff] to-[#1f6fff]"
                initial={{ width: "8%" }}
                whileInView={{ width: "48%" }}
                viewport={{ once: true }}
                transition={{ duration: 1.6, ease: "easeOut", delay: 0.3 }}
              />
            </span>
          </TrayCard>
        </div>
        <button
          type="button"
          disabled={!ready || Boolean(starting)}
          onClick={() => start("fake-text")}
          aria-label="Assemble a new Fake Text"
          className="group/slot grid h-36 w-28 shrink-0 place-items-center rounded-[1.5rem] bg-[#dfe4ef] shadow-[inset_0_2px_6px_#0b122222,inset_0_0_0_1px_#0b12220d] outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-40"
        >
          <span className="grid size-16 place-items-center rounded-full bg-[linear-gradient(180deg,#ffffff,#eef1f7)] text-[#0b1222]/60 shadow-[0_8px_18px_-8px_#0b122255,inset_0_1px_0_#fff] transition-transform duration-300 group-hover/slot:scale-110">
            <Plus className="size-7" strokeWidth={1.4} aria-hidden="true" />
          </span>
        </button>
      </div>
    </Widget>
  );
}

function TrayCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("relative h-36 w-28 shrink-0 rounded-[1.25rem] shadow-[0_10px_24px_-10px_#0b122266,0_0_0_1px_#0b12220f] transition-all duration-500 ease-out group-hover:-translate-y-1 sm:w-32", className)}>
      {children}
    </div>
  );
}

/** Plan tabs plus a dotted slider (ref: Wallpaper / Avatar / Upload tabs with slider). */
function CreditsWidget() {
  const [index, setIndex] = useState(Math.max(0, plans.findIndex((p) => p.highlighted)));
  const plan = plans[index];
  const fakeText = videoEstimates.find((v) => v.template === "fake-text");
  const perVideo = fakeText ? videoCredits(fakeText) : 25;
  const videos = Math.floor(plan.creditsPerMonth / perVideo);

  return (
    <Widget delay={0.1} className="gap-5 p-5 md:col-span-4">
      <div className="recess flex rounded-2xl bg-(--panel-2) p-1" role="tablist" aria-label="Plan">
        {plans.map((p, i) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            onClick={() => setIndex(i)}
            className="relative flex-1 rounded-xl py-1.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {i === index && <motion.span layoutId="plan-tab" transition={springy} className="absolute inset-0 rounded-xl bg-card shadow-sm ring-1 ring-foreground/5" />}
            <span className={cn("relative", i !== index && "text-muted-foreground")}>{p.name}</span>
          </button>
        ))}
      </div>
      <div className="px-1">
        <p className="text-xs text-muted-foreground">One-minute Fake Text videos a month</p>
        <motion.p key={plan.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={springy} className="text-5xl font-semibold tracking-[-0.05em] tabular-nums">
          ≈{videos}
        </motion.p>
        <p className="mt-1 text-sm text-muted-foreground">
          {plan.creditsPerMonth.toLocaleString()} credits · {formatUsd(plan.monthlyPriceUsd)}/mo · {perVideo} per video
        </p>
      </div>
      <div className="recess relative mx-1 flex h-3 items-center justify-between rounded-full bg-(--panel-2) px-2">
        {Array.from({ length: 9 }, (_, i) => <span key={i} className="size-1 rounded-full bg-primary/30" />)}
        <motion.span
          className="capsule absolute top-1/2 size-5 -translate-y-1/2 rounded-full"
          animate={{ left: `calc(${(index / (plans.length - 1)) * 100}% - ${index * 10}px)` }}
          transition={springy}
        />
      </div>
      <Link href="/billing" className="mt-auto px-1 text-sm font-medium text-primary hover:underline">See plans · Early access</Link>
    </Widget>
  );
}
