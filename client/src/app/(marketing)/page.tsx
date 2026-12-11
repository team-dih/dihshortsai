import type { Metadata } from "next";

import { FAQ } from "@/components/marketing/faq";
import { DemoShowcase } from "@/components/marketing/home/demo-showcase";
import { Hero } from "@/components/marketing/home/hero";
import { TemplateGallery } from "@/components/marketing/home/template-gallery";

export const metadata: Metadata = {
  title: "Cliploom | Vertical shorts from templates",
  description:
    "Cliploom turns a script, a list of questions or your own clips into ready-to-post vertical videos for TikTok, Reels and Shorts.",
};

export default function HomePage() {
  return (
    <main>
      <Hero />
      <DemoShowcase />
      <TemplateGallery />
      <FAQ />
    </main>
  );
}
