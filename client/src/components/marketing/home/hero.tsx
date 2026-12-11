import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { RainbowButton } from "@/components/marketing/rainbow-button";
import { Serif } from "@/components/marketing/section-heading";
import { primaryRainbow } from "@/components/marketing/brand";
import { PhoneFrame, StatusBadge, TemplateScreen } from "@/components/marketing/template-screen";
import { availableTemplates, templates, type Template } from "@/lib/template-catalog";
import { cn } from "@/lib/utils";

const bySlug = (slug: string) => templates.find((t) => t.slug === slug) as Template;

const phones = [
  { template: bySlug("would-you-rather"), className: "left-0 top-[14%] w-[38%]", rotate: -8, float: "[animation-delay:-3s]" },
  { template: bySlug("reddit-stories"), className: "right-0 top-[18%] w-[38%]", rotate: 8, float: "[animation-delay:-5s]" },
  { template: bySlug("fake-text"), className: "left-1/2 top-[4%] z-10 w-[47%] -translate-x-1/2", rotate: 0, float: "" },
];

// Entrances are CSS (globals.css), so the headline, the LCP element, shows as soon as the HTML paints.
const delay = (ms: number) => ({ animationDelay: `${ms}ms` });

export function Hero() {
  return (
    <section id="home" className="section-container scroll-mt-28 pt-32 md:pt-40">
      <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-8">
        <div className="flex flex-col items-start">
          <div className="motion-safe:animate-enter">
            <Link
              href="/#templates"
              className="group inline-flex items-center gap-2 rounded-full bg-foreground/[0.04] py-1 pr-3 pl-1 text-xs ring-1 ring-foreground/10 ring-inset transition-colors hover:bg-foreground/[0.07]"
            >
              <span className="rounded-full bg-primary px-2 py-0.5 font-medium text-primary-foreground">Early access</span>
              <span className="text-muted-foreground group-hover:text-foreground">
                {availableTemplates.length} templates live, more on the way
              </span>
              <ArrowRight aria-hidden="true" className="size-3 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <h1
            style={delay(80)}
            className="motion-safe:animate-enter mt-6 text-[2.75rem] leading-[1.02] font-medium tracking-tight text-foreground sm:text-6xl lg:text-[4.25rem]"
          >
            Make shorts from <Serif>templates,</Serif>
            <br />
            not timelines.
          </h1>

          <p style={delay(160)} className="motion-safe:animate-enter mt-6 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
            Cliploom turns a script, a list of questions or your own clips into a vertical video that&rsquo;s ready to
            post. Pick a format, fill it in, export.
          </p>

          <div style={delay(240)} className="motion-safe:animate-enter mt-8 flex flex-wrap items-center gap-3">
            <RainbowButton
              asChild
              href="/templates"
              variant="outline"
              size="lg"
              className={cn("rounded-xl px-6", primaryRainbow.className)}
              style={primaryRainbow.style}
            >
              Start creating
              <ArrowRight aria-hidden="true" className="transition-transform duration-200 group-hover:-rotate-45" />
            </RainbowButton>
            <Link
              href="/pricing"
              prefetch={true}
              className="inline-flex h-11 items-center rounded-xl px-5 text-sm font-medium text-foreground/80 ring-1 ring-foreground/15 ring-inset transition-colors hover:bg-accent hover:text-foreground"
            >
              See pricing
            </Link>
          </div>
        </div>

        <div className="relative mx-auto aspect-square w-full max-w-[26rem] sm:max-w-md lg:max-w-none">
          {phones.map(({ template, className, rotate, float }, i) => (
            <div
              key={template.slug}
              className={cn("absolute motion-safe:animate-phone-in", className)}
              style={{ rotate: `${rotate}deg`, ...delay(200 + i * 100) }}
            >
              <div className={cn("animate-float motion-reduce:animate-none", float)}>
                <PhoneFrame>
                  <TemplateScreen template={template} />
                </PhoneFrame>
                {template.status !== "available" && (
                  <StatusBadge status={template.status} className="absolute top-3 left-1/2 -translate-x-1/2 bg-background/80 backdrop-blur" />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <FormatMarquee />
    </section>
  );
}

function FormatMarquee() {
  const row = (copy: string) =>
    templates.map((t) => (
    <span key={`${copy}${t.slug}`} className="flex shrink-0 items-center gap-3 pr-8 text-sm text-muted-foreground">
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full", t.status === "available" ? "bg-emerald-500" : "bg-muted-foreground/40")}
      />
      {t.name}
    </span>
    ));

  return (
    <div className="mt-16 overflow-hidden border-y border-border/70 py-4 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] md:mt-20">
      <p className="sr-only">Formats: {templates.map((t) => t.name).join(", ")}</p>
      <div aria-hidden="true" className="flex w-max animate-marquee [--marquee-duration:60s] hover:[animation-play-state:paused] motion-reduce:animate-none">
        {row("a-")}
        {row("b-")}
      </div>
    </div>
  );
}
