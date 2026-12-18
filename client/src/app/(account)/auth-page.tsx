import Image from "next/image";
import Link from "next/link";
import { Captions, Mic } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Serif } from "@/components/marketing/section-heading";
import { ThemeToggle } from "@/components/marketing/theme-toggle";
import { AuthForm } from "./auth-form";

export function AuthPage({ signup }: { signup: boolean }) {
  const switchHref = signup ? "/login" : "/signup";
  const action = signup ? "Log in" : "Sign up";
  const prompt = signup ? "Already have an account?" : "New to Cliploom?";

  return (
    <main className="grid min-h-svh flex-1 lg:grid-cols-[minmax(30rem,40%)_1fr]">
      <div className="flex flex-col px-5 py-5 sm:px-9">
        <header className="flex items-center justify-between gap-2">
          <Link href="/" aria-label="Cliploom home"><BrandLogo alt="" className="h-5 sm:h-6" /></Link>
          <div className="flex items-center gap-2 text-sm">
            <ThemeToggle className="rounded-full bg-transparent hover:bg-accent" />
            <span className="hidden text-muted-foreground xl:inline">{prompt}</span>
            <Link className="grain-button rounded-full px-4 py-1.5 font-medium" href={switchHref}>{action}</Link>
          </div>
        </header>
        <section className="mx-auto my-auto w-full max-w-96 py-12">
          <AuthForm signup={signup} />
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {prompt} <Link href={switchHref} className="font-medium text-foreground underline underline-offset-4">{action}</Link>
          </p>
        </section>
      </div>
      <aside className="relative m-3 ml-0 hidden flex-col overflow-hidden rounded-[2rem] bg-foreground/[.035] bg-[url('/brand/navbar-grain.png')] p-10 ring-1 ring-foreground/5 lg:flex">
        <div aria-hidden className="relative my-auto aspect-[1.22] w-full max-w-[min(38rem,75vh)] self-center text-[clamp(12px,1vw,15px)]">
          {["/demos/wyr.webp", "/backgrounds/bg2.mp4.webp"].map((src, i) => (
            <div key={src} className={`absolute top-[18%] backdrop-blur-xl shadow-(--glass-shadow) aspect-9/16 w-[32%] overflow-hidden rounded-3xl border-4 border-background/60 brightness-75 ${i ? "right-[8%] rotate-9" : "left-[8%] -rotate-9"}`}>
              <Image src={src} alt="" fill unoptimized className="object-cover" />
            </div>
          ))}
          <div className="absolute isolate bottom-[4%] left-[29%] bg-background shadow-(--glass-shadow) flex aspect-9/16 w-[42%] flex-col justify-center gap-2 overflow-hidden rounded-[2rem] border-[5px] border-background/70 px-[3%]">
            <Image src="/backgrounds/bg1.mp4.webp" alt="" fill unoptimized className="-z-10 object-cover brightness-75" />
            <span className="self-start rounded-2xl rounded-bl-sm bg-zinc-800 px-3 py-2 text-white">Did you hear that?</span>
            <span className="self-end rounded-2xl rounded-br-sm bg-blue-600 px-3 py-2 text-white">I thought it was you 👀</span>
            <span className="self-start rounded-2xl rounded-bl-sm bg-zinc-800 px-3 py-2 text-white">I’m still at school.</span>
          </div>
          <div className="absolute backdrop-blur-xs shadow-(--glass-shadow) top-[2%] left-[2%] w-[44%] rounded-2xl p-4">
            <p className="mb-2 text-[.72em] tracking-widest text-muted-foreground uppercase">Your idea</p>
            <p className="font-medium">Two friends hear footsteps in an empty house.</p>
          </div>
          <span className="absolute backdrop-blur-xs shadow-(--glass-shadow) top-[64%] right-0 flex items-center gap-2 rounded-full px-4 py-3">
            <Mic className="size-4 text-blue-500" /> Voiceover
            <span className="flex items-center gap-0.5">
              {[6, 12, 8, 18, 11, 22, 14, 7, 11, 5].map((height, i) => <i key={i} className="w-0.5 rounded-full bg-blue-500" style={{ height }} />)}
            </span>
          </span>
          <span className="absolute backdrop-blur-xs shadow-(--glass-shadow) bottom-[10%] left-[3%] flex items-center gap-2 rounded-full px-4 py-3">
            <Captions className="size-5" /> Auto captions
          </span>
        </div>
        <div className="relative mt-10">
          <p className="text-4xl font-medium tracking-tighter xl:text-5xl">One idea. <Serif className="text-[1.15em] text-blue-600 dark:text-blue-500">One finished short.</Serif></p>
          <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-foreground/10 pt-5">
            {Object.entries({ Format: "Vertical 9:16", Resolution: "1080 × 1920", Export: "MP4" }).map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs tracking-widest text-muted-foreground uppercase">{label}</dt>
                <dd className="mt-2 text-sm font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </aside>
    </main>
  );
}
