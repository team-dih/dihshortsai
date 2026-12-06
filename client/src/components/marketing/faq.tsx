'use client';

import { useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { availableTemplates } from "@/lib/template-catalog";

const available = availableTemplates.map((t) => t.name);
const availableList =
  available.length > 1 ? `${available.slice(0, -1).join(", ")} and ${available.at(-1)}` : available[0];

type FAQItem = { question: string; answer: string };

const FAQData: FAQItem[] = [
  {
    question: "What is Cliploom?",
    answer:
      "Cliploom makes vertical short-form videos from templates. You pick a format, add your script, questions or clips, and Cliploom renders a 9:16 video ready to post.",
  },
  {
    question: "Which templates can I use today?",
    answer: `${availableList} are available now. The other formats on this page are in development and are marked Coming soon until you can actually use them.`,
  },
  {
    question: "Do I need video editing experience?",
    answer:
      "No. Templates handle the layout, timing and captions. You fill in the content, preview the result and export.",
  },
  {
    question: "Can I use my own footage and images?",
    answer:
      "Yes. Templates that use background video or images work with media you upload, such as your own gameplay recordings. Make sure you have the rights to anything you upload.",
  },
  {
    question: "How does pricing work?",
    answer:
      "Plans include monthly credits, and each step of making a video, like voiceover or rendering, uses a set number of them. The pricing page breaks down what a typical video costs.",
  },
  {
    question: "Who owns the videos I make?",
    answer: "You do. You can post and monetize videos you make with Cliploom.",
  },
];

export function FAQ({ items = FAQData }: { items?: FAQItem[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="section-container scroll-mt-28 pt-12! grid gap-8 md:grid-cols-[1fr_2fr]">
      <header className="flex flex-col items-start gap-1">
        <span className="text-sm font-medium text-muted-foreground tracking-widest">FAQ</span>
        <h2 className="text-3xl font-medium tracking-tight text-foreground sm:text-4xl md:text-5xl">
          Got <span className="font-(family-name:--font-instrument-serif) font-normal italic">questions?</span>
        </h2>
      </header>

      <LayoutGroup id="faq-list">
        <ul className="isolate flex flex-col">
          {items.map(({ question, answer }, index) => {
            const isOpen = activeIndex === index;
            const questionId = `faq-question-${index}`;
            const answerId = `faq-answer-${index}`;

            return (
              <motion.li layout key={question} className="relative rounded-2xl">
                {isOpen && (
                  <motion.div
                    layoutId="faq-active-highlight"
                    className="pointer-events-none absolute inset-0 -z-10 rounded-2xl bg-muted"
                    transition={{ type: "spring", stiffness: 380, damping: 34 }}
                  />
                )}
                <button
                  id={questionId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={answerId}
                  onClick={() => setActiveIndex(isOpen ? null : index)}
                  className="flex w-full cursor-pointer items-center justify-between gap-6 px-4 py-4 text-left"
                >
                  <span
                    className={`text-[15px] font-medium transition-colors duration-200 ${isOpen ? "text-foreground" : "text-foreground/60 hover:text-foreground"}`}
                  >
                    {question}
                  </span>
                  <motion.svg
                    aria-hidden="true"
                    viewBox="0 0 12 12"
                    className="size-3 shrink-0 text-foreground/50"
                    animate={{ rotate: isOpen ? 45 : 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <path
                      d="M6 1v10M1 6h10"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </motion.svg>
                </button>

                <div id={answerId} role="region" aria-labelledby={questionId}>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key={answerId}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: "easeInOut" }}
                        className="overflow-hidden"
                      >
                        <div className="max-w-2xl px-4 pb-5">
                          <motion.p
                            initial={{ filter: "blur(6px)" }}
                            animate={{ filter: "blur(0px)" }}
                            exit={{ filter: "blur(10px)" }}
                            transition={{ duration: 0.4, ease: "easeOut" }}
                            className="text-[15px] text-muted-foreground leading-relaxed"
                          >
                            {answer}
                          </motion.p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.li>
            );
          })}
        </ul>
      </LayoutGroup>
    </section>
  );
}
