"use client";

import {
  ArrowUp, ArrowUpRight, Columns2, FolderOpen, LayoutTemplate, MessagesSquare, Moon, Pause, Play, Plus, Sparkles, Sun,
} from "lucide-react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useProjectsReady, useProjectStore } from "@/lib/project-store";
import { editorHref, templates, type TemplateId } from "@/lib/templates";
import { cn } from "@/lib/utils";

import { springy, Waveform, Widget } from "./widget";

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

/** Creates a project from a template (optionally named) and opens it in the editor. */
export function useStartProject() {
  const router = useRouter();
  const ready = useProjectsReady();
  const createProject = useProjectStore((state) => state.createProject);
  const updateProject = useProjectStore((state) => state.updateProject);
  const [starting, setStarting] = useState<TemplateId | null>(null);
  return {
    ready,
    starting,
    start(id: TemplateId, name?: string) {
      if (!ready || starting) return;
      setStarting(id);
      const projectId = createProject(id);
      if (name?.trim()) updateProject(projectId, (project) => ({ ...project, name: name.trim() }));
      router.push(editorHref(projectId));
    },
  };
}

/** Section anchors for the rail; the ids live on each section heading. */
const railLinks = [
  { href: "#studio", label: "Your studio" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#recent-projects", label: "Library" },
  { href: "#playbook", label: "Hook playbook" },
  { href: "#coming-soon", label: "Coming soon" },
];

/**
 * The hero is one "device": a grained shell holding a rail, a big canvas with a
 * cut-out corner, and a column of stacked cards.
 */
export function OverviewHero() {
  const [playing, setPlaying] = useState(true);

  return (
    <Widget className="grain rounded-[2.4rem] bg-(--shell) p-2.5">
      <div className="relative grid gap-2.5 lg:grid-cols-[3.6rem_minmax(0,1fr)_17rem]">
        <Rail />
        {/* Notch button sitting in the seam between rail and canvas. */}
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause preview" : "Play preview"}
          className="glass absolute top-1/2 left-[3.9rem] z-20 hidden size-11 place-items-center rounded-full text-foreground outline-none [box-shadow:var(--glass-shadow),0_0_0_7px_var(--shell)] [translate:-50%_-50%] focus-visible:ring-3 focus-visible:ring-ring/50 lg:grid"
        >
          {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
        </button>
        <Canvas playing={playing} />
        <Aside />
      </div>
    </Widget>
  );
}

function Rail() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <nav aria-label="Overview sections" className="hidden flex-col items-center gap-2.5 lg:flex">
      <NewMenu />
      <div className="flex w-full flex-1 flex-col items-center gap-3 rounded-[1.6rem] bg-(--panel) py-5">
        {railLinks.map((link) => (
          <a
            key={link.href}
            href={link.href}
            title={link.label}
            aria-label={link.label}
            className="group grid size-7 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="h-2.5 w-2.5 rounded-[4px] bg-foreground/25 transition-all duration-300 group-hover:h-5 group-hover:bg-primary" />
          </a>
        ))}
        <button
          type="button"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          aria-label="Toggle theme"
          className="glass mt-auto grid size-10 place-items-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Sun className="size-4 dark:hidden" aria-hidden="true" />
          <Moon className="hidden size-4 dark:block" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

/** Glossy "+" that opens a frosted menu (ref: glowing FAB with glass popover). */
function NewMenu({ className }: { className?: string }) {
  const { start, ready } = useStartProject();
  const items = [
    { id: "fake-text" as const, icon: MessagesSquare },
    { id: "would-you-rather" as const, icon: Columns2 },
  ];
  const item = "gap-3 rounded-2xl px-3 py-2.5 text-[15px]";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Create new"
        className={cn(
          "capsule grid size-[3.6rem] place-items-center rounded-full outline-none transition-transform duration-300 hover:scale-105 active:scale-95 focus-visible:ring-3 focus-visible:ring-ring/50",
          className,
        )}
      >
        <Plus className="size-6" strokeWidth={1.6} aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" sideOffset={10} className="glass min-w-60 rounded-[1.6rem] bg-transparent p-2 ring-0">
        {items.map(({ id, icon: Icon }) => (
          <DropdownMenuItem key={id} disabled={!ready} onClick={() => start(id)} className={item}>
            <Icon className="size-5 text-muted-foreground" strokeWidth={1.6} aria-hidden="true" /> {templates[id].name}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator className="mx-2" />
        <DropdownMenuItem render={<Link href="/templates" />} className={item}>
          <LayoutTemplate className="size-5 text-muted-foreground" strokeWidth={1.6} aria-hidden="true" /> All templates
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/projects" />} className={item}>
          <FolderOpen className="size-5 text-muted-foreground" strokeWidth={1.6} aria-hidden="true" /> My projects
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Chunky tilted candy pills (ref: Earth / wind / fire chips). */
const chips = [
  { id: "fake-text", label: "Fake Text", icon: MessagesSquare, tilt: -4, c: "#1f7bff", edge: "#0b5ce0" },
  { id: "would-you-rather", label: "Would You Rather", icon: Columns2, tilt: 3, c: "#5b8cff", edge: "#3a62e8" },
] satisfies { id: TemplateId; label: string; icon: typeof Plus; tilt: number; c: string; edge: string }[];

function Canvas({ playing }: { playing: boolean }) {
  const hello = useGreeting();
  const reduce = useReducedMotion();
  const { start, starting, ready } = useStartProject();

  return (
    <div className="relative overflow-hidden rounded-[1.9rem] bg-(--panel) lg:min-h-[37rem]">
      {/* Soft blue bloom so the panel isn't flat. */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 -right-24 size-[28rem] rounded-full bg-primary/20 blur-3xl" />

      <div className="relative flex flex-col gap-7 p-6 sm:p-8 lg:pr-[17rem] lg:pb-44">
        <span className="glass inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium">
          <Sparkles className="size-3.5 text-primary" aria-hidden="true" /> {hello}
        </span>
        <div className="space-y-4">
          <h1 className="max-w-md text-[2.5rem] leading-[1] font-semibold tracking-[-0.05em] text-balance sm:text-[3.1rem]">
            Turn a chat into a short{" "}
            <span className="bg-gradient-to-r from-[#0a6cff] via-[#4b9bff] to-[#8ab8ff] bg-clip-text text-transparent">nobody skips.</span>
          </h1>
          <p className="max-w-sm text-[15px] leading-relaxed text-muted-foreground">
            Write the conversation. Cliploom voices every bubble, lays it over gameplay and exports a 9:16 MP4.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {chips.map(({ id, label, icon: Icon, tilt, c, edge }, i) => (
            <motion.button
              key={id}
              type="button"
              disabled={!ready || Boolean(starting)}
              onClick={() => start(id)}
              initial={reduce ? false : { opacity: 0, y: 24, rotate: 0 }}
              animate={{ opacity: 1, y: 0, rotate: tilt }}
              whileHover={reduce ? undefined : { rotate: 0, y: -3, scale: 1.04 }}
              whileTap={reduce ? undefined : { scale: 0.94 }}
              transition={{ ...springy, delay: reduce ? 0 : 0.3 + i * 0.08 }}
              style={{ backgroundColor: c, boxShadow: `inset 0 0 0 3px ${edge}, inset 0 3px 0 0 #ffffff59, inset 0 -6px 10px 0 ${edge}99, 0 14px 24px -10px ${c}` }}
              className="flex items-center gap-2.5 rounded-[1.4rem] py-3 pr-5 pl-3 text-lg font-semibold tracking-tight text-white outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-70"
            >
              <span className="grid size-8 place-items-center rounded-full" style={{ backgroundColor: edge }}>
                <Icon className="size-4.5" aria-hidden="true" />
              </span>
              {starting === id ? "Opening…" : label}
            </motion.button>
          ))}
          <motion.span initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, rotate: -2 }} transition={{ ...springy, delay: reduce ? 0 : 0.46 }}>
            <Link
              href="/templates"
              aria-label="All templates"
              style={{ boxShadow: "inset 0 0 0 3px #7fb2ff, inset 0 3px 0 0 #ffffff80, 0 14px 24px -12px #7fb2ff" }}
              className="grid size-[3.4rem] place-items-center rounded-[1.2rem] bg-[#a9cbff] text-[#0b4fc4] transition-transform hover:-translate-y-0.5 hover:rotate-2"
            >
              <LayoutTemplate className="size-5" aria-hidden="true" />
            </Link>
          </motion.span>
        </div>
      </div>

      <div className="relative mx-auto mb-6 w-fit lg:absolute lg:top-7 lg:right-8 lg:mb-0">
        <LivePreview playing={playing} />
      </div>

      <div className="relative px-4 pb-4 lg:absolute lg:right-[16.5rem] lg:bottom-4 lg:left-4 lg:p-0">
        <PromptBar />
      </div>

      <Cutout />
    </div>
  );
}

/** Glass input with a glowing caret (ref: "Type your answer") and a glossy send pill. */
function PromptBar() {
  const { start, starting, ready } = useStartProject();
  const [name, setName] = useState("");
  const [focused, setFocused] = useState(false);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        start("fake-text", name || "Untitled Fake Text");
      }}
      className="glass flex items-center gap-2 rounded-full p-1.5"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-foreground text-background">
        <Sparkles className="size-4" aria-hidden="true" />
      </span>
      <label htmlFor="story-name" className="sr-only">Name your story</label>
      <div className="relative min-w-0 flex-1">
        {!name && !focused && (
          <span aria-hidden="true" className="caret-glow pointer-events-none absolute top-1/2 left-2.5 h-6 w-[2.5px] -translate-y-1/2 rounded-full bg-primary" />
        )}
        <Input
          id="story-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Name your story…"
          className="h-10 border-0 bg-transparent pl-5 text-[15px] shadow-none caret-primary focus-visible:ring-0 dark:bg-transparent"
        />
      </div>
      <Button type="submit" disabled={!ready || Boolean(starting)} aria-label="Start a Fake Text with this name" className="capsule h-10 w-16 rounded-full border-0">
        <ArrowUp className="size-5" strokeWidth={2.4} aria-hidden="true" />
      </Button>
    </form>
  );
}

/**
 * The card nested in the canvas's bottom-right corner, wrapped in a shell-coloured
 * moat whose curved joins make the canvas look cut away around it.
 */
function Cutout() {
  const ready = useProjectsReady();
  const projects = useProjectStore((s) => s.projects);
  const messages = projects.reduce((n, { project }) => n + project.messages.length, 0);
  const voiced = projects.reduce((n, { project }) => n + project.messages.filter((m) => m.audio).length, 0);
  const value = (n: number) => (ready ? n : "–");
  const chipsList = [
    { label: `${value(projects.length)} projects`, on: false },
    { label: `${value(messages)} messages`, on: false },
    { label: `${value(voiced)} voiced`, on: true },
    { label: "9:16", on: false },
    { label: "1080p", on: false },
    { label: "MP4", on: true },
  ];
  const join = "radial-gradient(circle at 0 0, transparent 19.5px, var(--shell) 20px)";

  return (
    <div className="relative mx-4 mb-4 rounded-[1.6rem] bg-(--panel-2) p-4 lg:absolute lg:right-0 lg:bottom-0 lg:m-0 lg:w-[16rem] lg:rounded-none lg:rounded-tl-[2.1rem] lg:bg-(--shell) lg:p-0 lg:pt-2.5 lg:pl-2.5">
      <span aria-hidden="true" className="absolute -top-5 right-0 hidden size-5 lg:block" style={{ background: join }} />
      <span aria-hidden="true" className="absolute bottom-0 -left-5 hidden size-5 lg:block" style={{ background: join }} />
      <div className="space-y-3 lg:rounded-[1.6rem] lg:bg-(--panel) lg:p-4">
        <span className="block h-2.5 w-20 rounded-full bg-foreground/15" aria-hidden="true" />
        <p className="text-sm font-semibold">At a glance</p>
        <div className="grid grid-cols-3 gap-1.5">
          {chipsList.map((chip) => (
            <span
              key={chip.label}
              className={cn(
                "truncate rounded-full px-2 py-1 text-center text-[11px] font-medium tabular-nums",
                chip.on ? "bg-foreground text-background" : "ring-1 ring-foreground/15",
              )}
            >
              {chip.label}
            </span>
          ))}
        </div>
        <span className="flex gap-1" aria-hidden="true">
          {[10, 6, 6, 6, 6].map((w, i) => <span key={i} className="h-0.5 rounded-full bg-foreground/15" style={{ width: `${w * 4}px` }} />)}
        </span>
      </div>
    </div>
  );
}

const placeholderStack = [
  { title: "Your third story", meta: "Waiting in the wings" },
  { title: "Your second story", meta: "Coming right up" },
  { title: "Your first story", meta: "Tap + to start one" },
];

function Aside() {
  const ready = useProjectsReady();
  const projects = useProjectStore((s) => s.projects);
  const hello = useGreeting();
  const real = ready && projects.length > 0;
  const rows = real
    ? projects.slice(0, 3).toReversed().map(({ project, templateId }) => ({
        key: project.id,
        href: editorHref(project.id),
        title: project.name.trim() || "Untitled project",
        meta: `${templates[templateId].name} · ${project.messages.length} messages`,
      }))
    : placeholderStack.map((p) => ({ key: p.title, href: null, ...p }));

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex h-14 items-center justify-between rounded-full bg-(--panel) pr-2 pl-5">
        <span className="text-sm font-medium">{real ? "Recent stories" : hello}</span>
        <NewMenu className="size-10 lg:hidden" />
        <span className="hidden size-10 place-items-center rounded-full bg-(--panel-2) lg:grid" aria-hidden="true">
          <Sparkles className="size-4 text-primary" />
        </span>
      </div>

      {/* Stacked cards (ref: overlapping tiles with side handles), one per recent project. Hover fans them out. */}
      <div className="group/stack flex flex-col">
        {rows.map((row, i) => {
          const front = i === rows.length - 1;
          const className = cn(
            "relative flex items-start gap-2 rounded-[1.6rem] p-4 transition-all duration-500 ease-out",
            i > 0 && "-mt-14 group-hover/stack:-mt-5",
            front ? "glass min-h-32" : "min-h-28",
            !front && (i === rows.length - 2 ? "bg-(--panel-2)" : "bg-(--panel)"),
          );
          const body = (
            <>
              <span className="absolute top-5 left-3.5 h-7 w-4 rounded-md ring-1 ring-foreground/20" aria-hidden="true" />
              <span className="min-w-0 pl-7">
                <span className={cn("block truncate text-sm font-semibold", !row.href && "text-muted-foreground")}>{row.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{row.meta}</span>
              </span>
              {row.href && <ArrowUpRight className="ml-auto size-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
            </>
          );
          return row.href ? (
            <Link key={row.key} href={row.href} className={cn(className, "outline-none focus-visible:ring-3 focus-visible:ring-ring/50")}>{body}</Link>
          ) : (
            <div key={row.key} className={className}>{body}</div>
          );
        })}
      </div>

      <FanCard />
    </div>
  );
}

/** Card with a fan of posters peeking from the corner (ref: bottom-right fanned cards). */
function FanCard() {
  const posters = ["/backgrounds/bg1.mp4.webp", "/demos/wyr.webp", "/demos/faketext.webp"];
  return (
    <Link href="/templates" className="group relative flex min-h-44 flex-1 overflow-hidden rounded-[1.6rem] bg-(--panel) p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <div className="relative z-10 flex w-full items-start justify-between">
        <span className="rounded-full bg-foreground px-3 py-1 text-xs font-semibold text-background">Templates</span>
        <span className="grid size-7 place-items-center rounded-full ring-1 ring-foreground/25 transition-transform duration-300 group-hover:rotate-45">
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </span>
      </div>
      {posters.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt=""
          className="absolute aspect-9/16 w-24 origin-bottom-right rounded-xl object-cover shadow-xl ring-1 ring-foreground/10 transition-transform duration-500 ease-out group-hover:-translate-y-2"
          style={{ right: `${-3.5 + i * 1.5}rem`, bottom: `${-3.4 + i * 0.5}rem`, rotate: `${-24 + i * 12}deg` }}
        />
      ))}
      <span className="absolute bottom-4 left-4 z-10 max-w-[45%] text-xs text-muted-foreground">Browse every format</span>
    </Link>
  );
}

const script = [
  { from: "them", text: "did you take my hoodie again" },
  { from: "me", text: "which hoodie 👀" },
  { from: "them", text: "the one in your story. rn." },
  { from: "me", text: "ok that's a lookalike" },
  { from: "them", text: "it has my NAME on it" },
  { from: "me", text: "…returning it now" },
] as const;

/** A looping mini reel: gameplay underneath, iMessage bubbles arriving in time with a "voice". */
function LivePreview({ playing }: { playing: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const inView = useInView(ref, { margin: "-20px" });
  const reduce = useReducedMotion();
  const [count, setCount] = useState(reduce ? script.length : 1);
  const [typing, setTyping] = useState(false);
  const running = inView && playing && !reduce;

  useEffect(() => {
    const node = video.current;
    if (!node) return;
    if (running) node.play().catch(() => {});
    else node.pause();
  }, [running]);

  useEffect(() => {
    if (!running) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const next = script[count];
    if (!next) {
      timers.push(setTimeout(() => setCount(1), 2600));
    } else if (next.from === "them") {
      timers.push(setTimeout(() => setTyping(true), 500));
      timers.push(setTimeout(() => { setTyping(false); setCount((c) => c + 1); }, 1500));
    } else {
      timers.push(setTimeout(() => setCount((c) => c + 1), 1300));
    }
    return () => timers.forEach(clearTimeout);
  }, [count, running]);

  const visible = script.slice(0, count).map((m, i) => ({ ...m, i })).slice(-4);
  const speaker = typing ? "them" : script[count - 1]?.from;

  return (
    <div ref={ref} className="relative aspect-9/16 w-[12.5rem] overflow-hidden rounded-[2rem] bg-black shadow-[0_40px_70px_-30px_rgb(10_63_168/0.6)] ring-[5px] ring-[#0b0f18]">
      <video
        ref={video}
        className="absolute inset-0 size-full object-cover"
        src="/backgrounds/bg1.mp4"
        poster="/backgrounds/bg1.mp4.webp"
        muted
        loop
        playsInline
        aria-label="Minecraft parkour background"
      />
      <div className="absolute inset-0 bg-black/10" />

      <AnimatePresence>
        {speaker && (
          <motion.div
            key={speaker}
            initial={{ opacity: 0, y: -8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.9 }}
            transition={springy}
            className="absolute top-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-md"
          >
            <Waveform bars={5} active={running} className={cn("h-2.5 gap-[2px]", speaker === "me" ? "text-[#5aa8ff]" : "text-white/80")} barClassName="w-[2px]" />
            {speaker === "me" ? "You" : "Maya"}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute inset-x-2.5 top-[17%] overflow-hidden rounded-2xl bg-white text-black shadow-xl">
        <div className="flex flex-col items-center gap-0.5 border-b border-black/5 bg-[#f6f6f8] py-2">
          <span className="grid size-6 place-items-center rounded-full bg-gradient-to-b from-[#a5acb8] to-[#858c99] text-[10px] font-semibold text-white">M</span>
          <span className="text-[9px] font-medium">Maya</span>
        </div>
        <div className="flex h-[9rem] flex-col justify-end gap-1 overflow-hidden px-2 py-2">
          <AnimatePresence initial={false} mode="popLayout">
            {visible.map((m) => (
              <motion.div
                key={m.i}
                layout
                initial={{ opacity: 0, scale: 0.6, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={springy}
                style={{ originX: m.from === "me" ? 1 : 0, originY: 1 }}
                className={cn(
                  "max-w-[78%] rounded-[14px] px-2 py-1 text-[10px] leading-snug",
                  m.from === "me" ? "self-end bg-[#0a84ff] text-white" : "self-start bg-[#e9e9eb]",
                )}
              >
                {m.text}
              </motion.div>
            ))}
            {typing && (
              <motion.div
                key="typing"
                layout
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={springy}
                style={{ originX: 0, originY: 1 }}
                className="flex gap-0.5 self-start rounded-[14px] bg-[#e9e9eb] px-2.5 py-2"
              >
                {[0, 1, 2].map((d) => (
                  <motion.span
                    key={d}
                    className="size-1 rounded-full bg-black/40"
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ duration: 0.9, repeat: Infinity, delay: d * 0.15 }}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
