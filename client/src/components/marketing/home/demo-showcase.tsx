import { Reveal } from "@/components/marketing/reveal";
import { SectionHeading, Serif } from "@/components/marketing/section-heading";
import { PhoneFrame, StatusBadge, TemplateScreen } from "@/components/marketing/template-screen";
import { templates } from "@/lib/template-catalog";
import { cn } from "@/lib/utils";

const showcase = ["fake-text", "would-you-rather", "reddit-stories", "quiz-trivia", "split-screen"]
  .map((slug) => templates.find((t) => t.slug === slug))
  .filter((t) => t !== undefined);

export function DemoShowcase() {
  return (
    <section id="showcase" className="section-container scroll-mt-28 pt-12 md:pt-16">
      <Reveal>
        <SectionHeading
          eyebrow="SHOWCASE"
          description="Every video renders at 1080×1920, ready for TikTok, Reels and Shorts. Formats marked Coming soon are shown as mockups until they ship."
        >
          Built for the <Serif>vertical</Serif> feed.
        </SectionHeading>
      </Reveal>

      <div className="-mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-12 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
        {showcase.map((template, i) => (
          <Reveal
            key={template.slug}
            delay={i * 0.07}
            className={cn("w-[58vw] max-w-[14rem] shrink-0 snap-center lg:w-auto lg:max-w-none", i % 2 === 1 && "lg:translate-y-10")}
          >
            <figure>
              <PhoneFrame className="transition-transform duration-500 ease-out hover:-translate-y-1.5">
                <TemplateScreen template={template} />
              </PhoneFrame>
              <figcaption className="mt-3 flex flex-col items-start gap-1.5 px-1">
                <span className="text-sm leading-snug font-medium text-foreground">{template.name}</span>
                <StatusBadge status={template.status} />
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
