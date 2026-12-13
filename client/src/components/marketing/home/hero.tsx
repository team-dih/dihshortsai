import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CreateLink } from "@/components/marketing/create-link";
import { Serif } from "@/components/marketing/section-heading";
import { availableTemplates } from "@/lib/template-catalog";

export function Hero() {
  return (
    <section id="home" className="relative isolate flex flex-col items-center px-4 pt-28 text-center sm:pt-36">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -bottom-16 -z-10 bg-[url('/brand/navbar-grain.png')] opacity-55 [mask-image:radial-gradient(ellipse_at_50%_59%,black_14%,rgb(0_0_0/0.72)_35%,transparent_74%)] dark:opacity-70"
      />
      <Link
        href="/#templates"
        className="group inline-flex items-center gap-2 rounded-full border bg-foreground/[0.035] py-1 pr-3 pl-1 text-xs transition-colors hover:bg-accent sm:text-sm"
      >
        <span className="rounded-full bg-blue-600 px-2 py-1 text-[11px] leading-none font-semibold text-white">Early access</span>
        Explore {availableTemplates.length} video templates
        <ChevronRight aria-hidden className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
      </Link>
      <h1 className="mt-6 text-[min(9.2vw,4.5rem)] leading-[1.05] font-medium tracking-tighter">
        Viral faceless videos.{" "}
        <span className="block">
          Create
          <Serif className="ml-4 text-[1.16em] leading-none text-blue-600 dark:text-blue-500">in seconds</Serif>
        </span>
      </h1>
      <p className="mt-5 max-w-[29em] text-base leading-snug text-balance text-muted-foreground sm:text-xl">
        Make chat stories and Would You Rather videos with AI voices, captions and gameplay.
      </p>
      <div className="mt-8 flex items-center gap-5 sm:gap-7">
        <CreateLink>Start creating</CreateLink>
        <Link href="/pricing" prefetch className="py-3 text-sm font-medium text-muted-foreground hover:text-foreground">
          See pricing
        </Link>
      </div>
    </section>
  );
}
