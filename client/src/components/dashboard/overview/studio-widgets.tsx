"use client";

import { ArrowRight, ArrowUpRight, AudioLines, Check, Coins, Gamepad2, LayoutDashboard, Sparkles, Upload } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatUsd, plans, videoCredits, videoEstimates } from "@/lib/pricing";
import { fakeTextSteps, projectSteps } from "@/lib/project-progress";
import { useProjectsReady, useProjectStore } from "@/lib/project-store";
import { editorHref, templates } from "@/lib/templates";
import { cn } from "@/lib/utils";

import { useStartProject } from "./hero";
import { CountUp, easeOut, Eyebrow, SectionHeader, springy, Waveform, Widget } from "./widget";

export function StudioWidgets() {
  return (
    <section aria-labelledby="studio" className="space-y-5">
      <SectionHeader eyebrow="Your studio" icon={LayoutDashboard} title={<span id="studio">Pick up right where you left off.</span>} />
      <div className="grid gap-4 md:grid-cols-6 lg:grid-cols-12">
        <ContinueWidget />
        <StatsWidget />
        <VoicesWidget />
        <LibraryWidget />
        <CreditsWidget />
      </div>
    </section>
  );
}

function ProgressRing({ value, total }: { value: number; total: number }) {
  const reduce = useReducedMotion();
  const c = 2 * Math.PI * 26;
  return (
    <div className="relative grid size-[4.5rem] shrink-0 place-items-center">
      <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r="26" fill="none" strokeWidth="6" className="stroke-primary/12" />
        <motion.circle
          cx="32" cy="32" r="26" fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-primary"
          strokeDasharray={c}
          initial={{ strokeDashoffset: reduce ? c * (1 - value / total) : c }}
          whileInView={{ strokeDashoffset: c * (1 - value / total) }}
          viewport={{ once: true }}
          transition={{ duration: 1.2, ease: easeOut, delay: 0.2 }}
        />
      </svg>
      <span className="text-center leading-none">
        <span className="block text-lg font-semibold tabular-nums">{value}/{total}</span>
        <span className="text-[10px] text-muted-foreground">ready</span>
      </span>
    </div>
  );
}

function ContinueWidget() {
  const ready = useProjectsReady();
  const projects = useProjectStore((s) => s.projects);
  const { start, starting } = useStartProject();
  const latest = projects[0];
  const className = "md:col-span-6 lg:col-span-7";

  if (!ready) {
    return (
      <Widget className={cn(className, "gap-4 p-6")} aria-busy="true">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className="h-24 w-full" />
      </Widget>
    );
  }

  if (!latest) {
    return (
      <Widget className={cn(className, "gap-6 p-6 sm:p-7")}>
        <Eyebrow icon={Sparkles}>Your first video</Eyebrow>
        <div className="space-y-2">
          <h3 className="text-2xl font-semibold tracking-[-0.03em]">Five small steps to your first short.</h3>
          <p className="max-w-md text-[15px] text-muted-foreground">Start a Fake Text project and this card turns into your checklist, ticking off each step as you go.</p>
        </div>
        <ol className="flex flex-wrap gap-2">
          {fakeTextSteps.map((s, i) => (
            <motion.li
              key={s.id}
              initial={{ opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ ...springy, delay: 0.1 + i * 0.06 }}
              className="flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground"
            >
              <span className="grid size-4 place-items-center rounded-full bg-background text-[10px] tabular-nums">{i + 1}</span>
              {s.label}
            </motion.li>
          ))}
        </ol>
        <div>
          <Button size="lg" className="gloss h-10 rounded-full px-5" disabled={Boolean(starting)} onClick={() => start("fake-text")}>
            {starting ? "Opening…" : "Start a Fake Text"} <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </div>
      </Widget>
    );
  }

  const { project, templateId } = latest;
  const steps = projectSteps(templateId, project);
  const done = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  const name = project.name.trim() || "Untitled project";
  const others = projects.length - 1;

  return (
    <Widget className={cn(className, "overflow-visible")}>
      {/* Stacked cards peeking behind, one per other project (up to two). */}
      {others > 0 && <span aria-hidden="true" className="absolute inset-x-6 -bottom-2 h-6 rounded-b-[1.75rem] bg-card/70 ring-1 ring-foreground/5" />}
      {others > 1 && <span aria-hidden="true" className="absolute inset-x-12 -bottom-4 h-6 rounded-b-[1.75rem] bg-card/40 ring-1 ring-foreground/5" />}
      <div className="relative flex h-full flex-col gap-6 rounded-[1.75rem] bg-card p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <Eyebrow icon={Sparkles}>Continue editing</Eyebrow>
            <h3 className="truncate text-2xl font-semibold tracking-[-0.03em]">{name}</h3>
            <Badge variant="secondary">{templates[templateId].name}</Badge>
          </div>
          <ProgressRing value={done} total={steps.length} />
        </div>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {steps.map((s, i) => (
            <motion.li
              key={s.id}
              initial={{ opacity: 0, x: -8 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ ...springy, delay: 0.15 + i * 0.05 }}
              className={cn("flex items-center gap-2.5 text-sm", s.done ? "text-muted-foreground" : "text-foreground")}
            >
              <span className={cn("grid size-5 shrink-0 place-items-center rounded-full", s.done ? "bg-primary text-primary-foreground" : "ring-1 ring-foreground/15")}>
                {s.done && <Check className="size-3" strokeWidth={3} aria-hidden="true" />}
              </span>
              <span className={cn(s.done && "line-through decoration-foreground/20")}>{s.label}</span>
            </motion.li>
          ))}
        </ul>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-accent/60 px-4 py-3">
          <p className="text-sm text-accent-foreground">
            {next ? <>Next up: <span className="font-semibold">{next.label.toLowerCase()}</span></> : <span className="font-semibold">Ready to export 🎬</span>}
          </p>
          <Link href={editorHref(project.id)} className={buttonVariants({ className: "gloss rounded-full px-4" })}>
            Resume <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Widget>
  );
}

function StatsWidget() {
  const ready = useProjectsReady();
  const projects = useProjectStore((s) => s.projects);
  const messages = projects.reduce((n, { project }) => n + project.messages.length, 0);
  const voiced = projects.flatMap(({ project }) => project.messages.filter((m) => m.audio));
  const seconds = voiced.reduce((n, m) => n + (m.audio?.durationSeconds ?? 0), 0);
  const stats = [
    { label: "Projects", value: projects.length },
    { label: "Messages written", value: messages },
    { label: "Voiceovers", value: voiced.length },
    { label: "Voice time", value: seconds, format: (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}` },
  ];

  return (
    <Widget delay={0.06} className="p-6 md:col-span-6 lg:col-span-5">
      <Eyebrow>Your numbers</Eyebrow>
      <dl className="mt-5 grid flex-1 grid-cols-2 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col justify-between gap-3 rounded-2xl bg-muted/70 p-4">
            <dt className="text-xs font-medium text-muted-foreground">{s.label}</dt>
            <dd className="text-3xl font-semibold tracking-[-0.04em]">
              {ready ? <CountUp value={s.value} format={s.format} /> : <Skeleton className="h-8 w-12" />}
            </dd>
          </div>
        ))}
      </dl>
    </Widget>
  );
}

function VoicesWidget() {
  return (
    <Widget interactive delay={0.04} className="group overflow-hidden bg-[linear-gradient(160deg,#0b1a3d,#0a2a6b)] p-6 text-white md:col-span-3 lg:col-span-4 dark:bg-[linear-gradient(160deg,#0a1530,#0b2660)]">
      <div aria-hidden="true" className="absolute -top-16 -right-10 size-48 rounded-full bg-[#3d8bff]/40 blur-3xl" />
      <div className="relative flex h-full flex-col gap-5">
        <span className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.12em] text-white/60 uppercase">
          <AudioLines className="size-3.5" aria-hidden="true" /> AI voices
        </span>
        <div className="grid flex-1 place-items-center py-2">
          <div className="grid size-28 place-items-center rounded-full bg-white/10 ring-1 ring-white/20 backdrop-blur-md transition-transform duration-500 group-hover:scale-105">
            <Waveform bars={11} className="h-10 text-[#8fc2ff]" />
          </div>
        </div>
        <div>
          <h3 className="text-lg font-semibold tracking-tight">Every bubble speaks.</h3>
          <p className="text-sm text-white/65">Two voices, adjustable speed, regenerated whenever you edit a line.</p>
        </div>
      </div>
    </Widget>
  );
}

function LibraryWidget() {
  return (
    <Widget interactive delay={0.08} className="group min-h-72 overflow-hidden text-white md:col-span-3 lg:col-span-4">
      <video
        className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105"
        src="/backgrounds/bg1.mp4"
        poster="/backgrounds/bg1.mp4.webp"
        autoPlay
        muted
        loop
        playsInline
        aria-hidden="true"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/20" />
      <div className="relative flex h-full flex-col justify-between gap-4 p-6">
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-black/35 px-3 py-1 text-[11px] font-medium tracking-[0.12em] uppercase backdrop-blur-md">
          <Gamepad2 className="size-3.5" aria-hidden="true" /> Background library
        </span>
        <div className="space-y-3">
          <div>
            <h3 className="text-lg font-semibold tracking-tight">Minecraft parkour, ready to go.</h3>
            <p className="text-sm text-white/75">Or bring your own clip and crop it to 9:16.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium ring-1 ring-white/25 backdrop-blur-md">
            <Upload className="size-3.5" aria-hidden="true" /> Uploads supported
          </span>
        </div>
      </div>
    </Widget>
  );
}

function CreditsWidget() {
  const rows = videoEstimates.filter((v) => v.template in templates).map((v) => ({ name: v.name, credits: videoCredits(v) }));
  const plan = plans.find((p) => p.highlighted) ?? plans[0];
  const max = Math.max(...rows.map((r) => r.credits));

  return (
    <Widget delay={0.12} className="gap-5 p-6 md:col-span-6 lg:col-span-4">
      <div className="flex items-center justify-between gap-2">
        <Eyebrow icon={Coins}>Credits</Eyebrow>
        <Badge variant="outline">Early access</Badge>
      </div>
      <div>
        <h3 className="text-lg font-semibold tracking-tight">What a 1-minute video costs</h3>
        <p className="text-sm text-muted-foreground">Voiceover and 1080p render, before billing launches.</p>
      </div>
      <ul className="space-y-3">
        {rows.map((r, i) => (
          <li key={r.name} className="space-y-1.5">
            <div className="flex justify-between text-sm">
              <span>{r.name}</span>
              <span className="font-medium tabular-nums">{r.credits} credits</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#5aa8ff] to-primary"
                initial={{ width: 0 }}
                whileInView={{ width: `${(r.credits / max) * 100}%` }}
                viewport={{ once: true }}
                transition={{ duration: 1, ease: easeOut, delay: 0.2 + i * 0.1 }}
              />
            </div>
          </li>
        ))}
      </ul>
      <Link href="/billing" className="group mt-auto flex items-center justify-between rounded-2xl bg-muted/70 px-4 py-3 text-sm transition-colors hover:bg-accent">
        <span>
          {plan.name} gives {plan.creditsPerMonth.toLocaleString()} credits for {formatUsd(plan.monthlyPriceUsd)}/mo
        </span>
        <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
      </Link>
    </Widget>
  );
}
