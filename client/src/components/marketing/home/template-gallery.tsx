"use client";

import { useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeftRight,
  ArrowRight,
  Captions,
  FileText,
  Gamepad2,
  Hand,
  Images,
  Lightbulb,
  ListChecks,
  MessageCircle,
  Rows2,
  Scissors,
  Smile,
  Sparkles,
  Split,
  type LucideIcon,
} from "lucide-react";
import { RainbowButton } from "@/components/marketing/rainbow-button";
import { brandRainbow } from "@/components/marketing/brand";
import { Reveal } from "@/components/marketing/reveal";
import { SectionHeading, Serif } from "@/components/marketing/section-heading";
import { PhoneFrame, StatusBadge, TemplateScreen } from "@/components/marketing/template-screen";
import { templateCategories, templates, type Template, type TemplateCategory } from "@/lib/template-catalog";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  "fake-text": MessageCircle,
  "would-you-rather": Split,
  "reddit-stories": FileText,
  "roblox-rants": Gamepad2,
  "ai-storytelling": Sparkles,
  "this-or-that": ArrowLeftRight,
  "quiz-trivia": ListChecks,
  riddles: Lightbulb,
  "guess-the-emoji": Smile,
  "never-have-i-ever": Hand,
  "split-screen": Rows2,
  "narrated-slideshows": Images,
  "auto-captions": Captions,
  "ai-clipper": Scissors,
};

type Filter = "All" | TemplateCategory;
const filters: Filter[] = ["All", ...templateCategories];

export function TemplateGallery() {
  const [filter, setFilter] = useState<Filter>("All");
  const [selectedSlug, setSelectedSlug] = useState(templates[0].slug);
  const previewRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  const visible = filter === "All" ? templates : templates.filter((t) => t.category === filter);
  const selected = templates.find((t) => t.slug === selectedSlug) ?? templates[0];

  const select = (slug: string) => {
    setSelectedSlug(slug);
    // On narrow screens the preview sits above the list, so bring it into view.
    if (window.matchMedia("(max-width: 1023px)").matches) {
      previewRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
  };

  return (
    <section id="templates" className="section-container scroll-mt-28 pt-12 md:pt-16">
      <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          eyebrow="TEMPLATES"
          description="Stories, games and tools for the formats that do well on short-form feeds. Pick one to preview it."
        >
          Pick a <Serif>format.</Serif>
        </SectionHeading>
        <FilterPills value={filter} onChange={setFilter} />
      </Reveal>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div ref={previewRef} className="scroll-mt-24 lg:order-2">
          <div className="lg:sticky lg:top-24">
            <TemplateDetail template={selected} />
          </div>
        </div>

        <LayoutGroup id="template-gallery">
          <motion.ul layout className="isolate grid content-start gap-1 sm:grid-cols-2 lg:order-1">
            <AnimatePresence mode="popLayout" initial={false}>
              {visible.map((template) => (
                <motion.li
                  key={template.slug}
                  layout
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.22 }}
                  className="relative"
                >
                  <TemplateCard
                    template={template}
                    selected={template.slug === selected.slug}
                    onSelect={() => select(template.slug)}
                  />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        </LayoutGroup>
      </div>
    </section>
  );
}

function FilterPills({ value, onChange }: { value: Filter; onChange: (filter: Filter) => void }) {
  return (
    <div
      role="group"
      aria-label="Filter templates"
      className="inline-flex max-w-full shrink-0 flex-wrap gap-1 self-start rounded-full bg-foreground/[0.04] p-1 ring-1 ring-foreground/[0.08] ring-inset md:self-auto"
    >
      {filters.map((option) => {
        const active = option === value;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option)}
            className="relative min-h-9 cursor-pointer rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring aria-pressed:text-foreground"
          >
            {active && (
              <motion.span
                layoutId="template-filter"
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-background shadow-[0_1px_3px_rgb(0_0_0/0.15)] ring-1 ring-foreground/10 ring-inset dark:bg-accent"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <span className="relative">{option}</span>
          </button>
        );
      })}
    </div>
  );
}

function TemplateCard({ template, selected, onSelect }: { template: Template; selected: boolean; onSelect: () => void }) {
  const Icon = icons[template.slug] ?? Sparkles;

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className="group relative flex h-full w-full cursor-pointer items-start gap-3.5 rounded-2xl p-4 text-left transition-colors hover:bg-foreground/[0.025] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
    >
      {selected && (
        <motion.span
          layoutId="template-active"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 rounded-2xl bg-muted ring-1 ring-foreground/[0.06] ring-inset"
          transition={{ type: "spring", stiffness: 380, damping: 34 }}
        />
      )}
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-xl ring-1 ring-foreground/10 ring-inset transition-colors",
          selected ? "bg-background text-foreground dark:bg-accent" : "bg-foreground/[0.03] text-muted-foreground group-hover:text-foreground",
        )}
      >
        <Icon aria-hidden="true" className="size-[18px]" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <span
          className={cn(
            "text-[15px] leading-snug font-medium transition-colors",
            selected ? "text-foreground" : "text-foreground/75 group-hover:text-foreground",
          )}
        >
          {template.name}
        </span>
        <span className="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">{template.description}</span>
        <StatusBadge status={template.status} className="mt-1.5" />
      </span>
    </button>
  );
}

function TemplateDetail({ template }: { template: Template }) {
  const available = template.status === "available";

  return (
    <div className="flex items-center gap-5 sm:gap-8 lg:flex-col lg:items-stretch lg:gap-6">
      <PhoneFrame className="w-[44%] max-w-[15rem] shrink-0 lg:mx-auto lg:w-full">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={template.slug}
            initial={{ opacity: 0, scale: 1.04, filter: "blur(8px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(8px)" }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <TemplateScreen template={template} />
          </motion.div>
        </AnimatePresence>
      </PhoneFrame>

      <div aria-live="polite" className="flex min-w-0 flex-col items-start gap-2.5">
        <StatusBadge status={template.status} />
        <h3 className="text-xl font-medium tracking-tight text-foreground sm:text-2xl">{template.name}</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">{template.description}</p>
        {available ? (
          <RainbowButton
            asChild
            href="/templates"
            variant="outline"
            size="lg"
            className="mt-2 w-full rounded-xl px-4"
            style={brandRainbow}
          >
            Use this template
            <ArrowRight aria-hidden="true" className="transition-transform duration-200 group-hover:-rotate-45" />
          </RainbowButton>
        ) : (
          <p className="mt-2 flex h-11 w-full items-center justify-center rounded-xl bg-foreground/[0.03] px-4 text-sm text-muted-foreground ring-1 ring-foreground/10 ring-inset">
            In development
          </p>
        )}
      </div>
    </div>
  );
}
