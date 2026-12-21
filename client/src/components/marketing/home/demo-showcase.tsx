"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { preload } from "react-dom";
import { useInView, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogBackdrop, DialogClose, DialogPortal, DialogPrimitive, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import styles from "./demo-showcase.module.css";

// Each file name maps to a matching MP4 and WebP poster in public/demos.
const demos = [
  { file: "faketext", title: "Text story" },
  { file: "wyr", title: "Would You Rather" },
  { file: "faketext", title: "Text story" },
  { file: "wyr", title: "Would You Rather" },
  { file: "faketext", title: "Text story" },
  { file: "wyr", title: "Would You Rather" },
  { file: "faketext", title: "Text story" },
];

const initialSlide = 2;
const count = demos.length;
const wrap = (index: number) => (index + count) % count;

export function DemoShowcase() {
  preload(`/demos/${demos[initialSlide].file}.webp`, { as: "image", fetchPriority: "high" });
  const [active, setActive] = useState(initialSlide);
  const [open, setOpen] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const centerButton = useRef<HTMLButtonElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const visible = useInView(track);
  const reduceMotion = useReducedMotion();
  const selected = demos[active];
  const move = (step: number) => setActive((current) => wrap(current + step));

  return (
    <section
      id="showcase"
      aria-label="Videos made with Cliploom"
      aria-roledescription="carousel"
      className="mx-auto mt-10 w-full max-w-[76rem] pb-8 sm:mt-14"
      onKeyDown={(event) => {
        if (event.target instanceof HTMLVideoElement) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
          if (track.current?.contains(event.target as Node)) {
            requestAnimationFrame(() => centerButton.current?.focus({ preventScroll: true }));
          }
        }
      }}
    >
      <Dialog open={open} onOpenChange={setOpen}>
        <div
          ref={track}
          className={styles.track}
          onTouchStart={({ touches }) => {
            touch.current = { x: touches[0].clientX, y: touches[0].clientY };
          }}
          onTouchEnd={({ changedTouches }) => {
            if (!touch.current) return;
            const dx = changedTouches[0].clientX - touch.current.x;
            const dy = changedTouches[0].clientY - touch.current.y;
            touch.current = null;
            if (Math.abs(dx) > Math.max(36, Math.abs(dy))) move(dx < 0 ? 1 : -1);
          }}
        >
          {demos.map(({ file, title }, index) => {
            const half = Math.floor(count / 2);
            const offset = wrap(index - active + half) - half;
            const center = offset === 0;
            const base = `/demos/${file}`;
            return (
              <DialogTrigger
                key={index}
                ref={center ? centerButton : undefined}
                className={styles.slide}
                style={{ translate: `${offset * 106}% 0` }}
                data-center={center}
                inert={Math.abs(offset) > 2}
                tabIndex={center ? 0 : -1}
                aria-label={`Play ${title}, ${index + 1} of ${count}`}
                onClick={() => setActive(index)}
              >
                {center && !open ? (
                  <video
                    className={styles.media}
                    src={visible && !reduceMotion ? `${base}.mp4` : undefined}
                    poster={`${base}.webp`}
                    muted autoPlay loop playsInline
                  />
                ) : (
                  <Image className={styles.media} src={`${base}.webp`} alt="" fill unoptimized draggable={false} />
                )}
                <span aria-hidden className={`${styles.glassControl} absolute top-3 right-3 grid size-9 place-items-center`}>
                  <Play aria-hidden className="size-4 fill-current" />
                </span>
                <span className={`${styles.glassControl} ${styles.label}`}>{title}</span>
              </DialogTrigger>
            );
          })}
        </div>
        <div className="mx-auto mt-5 flex max-w-sm items-center justify-between px-5">
          <Button variant="ghost" size="icon-xl" className={styles.carouselArrow} aria-label="Previous demo" onClick={() => move(-1)}>
            <ArrowLeft />
          </Button>
          <p aria-live="polite" aria-atomic className="text-sm font-medium">
            {selected.title} <span className="sr-only">{active + 1} of {count}</span>
          </p>
          <Button variant="ghost" size="icon-xl" className={styles.carouselArrow} aria-label="Next demo" onClick={() => move(1)}>
            <ArrowRight />
          </Button>
        </div>

        <DialogPortal>
          <DialogBackdrop className="bg-black/85 backdrop-blur-xl" />
          <DialogPrimitive.Popup className={styles.popup} finalFocus={centerButton}>
            <div className="relative aspect-9/16 overflow-hidden rounded-3xl bg-black ring-1 ring-white/15">
              {open && (
                <video
                  key={active}
                  className={styles.media}
                  src={`/demos/${selected.file}.mp4`}
                  poster={`/demos/${selected.file}.webp`}
                  aria-label={selected.title}
                  autoPlay
                  controls
                  playsInline
                  onEnded={() => move(1)}
                />
              )}
              <div aria-hidden className="pointer-events-none absolute inset-x-4 top-3 flex gap-1">
                {demos.map((_, index) => (
                  <span key={index} className={`h-0.5 flex-1 rounded-full ${index <= active ? "bg-white" : "bg-white/35"}`} />
                ))}
              </div>
              <DialogTitle className={`${styles.glassControl} pointer-events-none absolute top-6 left-4 px-3 py-2 text-xs font-medium`}>
                {selected.title}
              </DialogTitle>
              <DialogClose aria-label="Close preview" className={`${styles.glassControl} absolute top-5 right-3 grid size-10 cursor-pointer place-items-center`}>
                <X className="size-4" />
              </DialogClose>
            </div>
            <Button className={`${styles.glassControl} ${styles.previous}`} size="icon-xl" variant="ghost" aria-label="Previous video" onClick={() => move(-1)}>
              <ChevronLeft />
            </Button>
            <Button className={`${styles.glassControl} ${styles.next}`} size="icon-xl" variant="ghost" aria-label="Next video" onClick={() => move(1)}>
              <ChevronRight />
            </Button>
            <Link href="/templates" className="mt-4 inline-flex items-center gap-3 rounded-full bg-blue-600 px-5 py-3 text-sm font-medium hover:bg-blue-700">
              Create your own <ArrowRight className="size-4" />
            </Link>
          </DialogPrimitive.Popup>
        </DialogPortal>
      </Dialog>
    </section>
  );
}
