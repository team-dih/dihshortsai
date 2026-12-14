"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { SlidingSelector } from "@/components/marketing/sliding-selector";
import { ThemeToggle } from "@/components/marketing/theme-toggle";
import { authConfigured, getAuthClient } from "@/lib/supabase-auth";

const tabs = [
  { label: "Home", href: "/" },
  { label: "Templates", href: "/#templates" },
  { label: "Pricing", href: "/pricing", prefetch: true },
  { label: "FAQ", href: "/#faq" },
];

const themeToggleClass = "size-10 rounded-full bg-transparent p-0 text-foreground hover:bg-accent";

function useSignedIn() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    if (!authConfigured) return;
    const auth = getAuthClient();
    void auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    const { data } = auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);
  return signedIn;
}

function DashboardLink({ signedIn, className = "" }: { signedIn: boolean; className?: string }) {
  return (
    <Link
      href={signedIn ? "/dashboard" : "/signup"}
      className={`grain-button group inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full pr-1.5 pl-3.5 text-sm font-medium transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${className}`}
    >
      {signedIn ? "Dashboard" : "Sign up"}
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/15 dark:bg-white">
        <ArrowUpRight aria-hidden="true" className="size-3.5 motion-safe:transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

function GithubLink() {
  return (
    <a
      href="https://github.com/ItzFalco08"
      target="_blank"
      rel="noreferrer"
      aria-label="GitHub"
      className="flex size-10 items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent"
    >
      <Image src="/brand/github.png" alt="" width={20} height={20} unoptimized className="dark:invert" />
    </a>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const pageTab = tabs.find(({ href }) => href === pathname)?.label ?? "";
  const [activeTab, setActiveTab] = useState(pageTab);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const signedIn = useSignedIn();

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 24);
    const syncActiveTab = () => {
      const tab = tabs.find(({ href }) => href === `${window.location.pathname}${window.location.hash}`);
      setActiveTab(tab?.label ?? pageTab);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };

    updateScrollState();
    syncActiveTab();
    window.addEventListener("hashchange", syncActiveTab);
    window.addEventListener("popstate", syncActiveTab);
    window.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("hashchange", syncActiveTab);
      window.removeEventListener("popstate", syncActiveTab);
      window.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [pageTab]);

  const selectTab = (label: string) => {
    setActiveTab(label);
    setIsMenuOpen(false);
  };

  return (
    <motion.nav
      aria-label="Main navigation"
      animate={{
        width: isScrolled ? "min(60rem, calc(100vw - 1.5rem))" : "min(48rem, calc(100vw - 1.5rem))",
      }}
      transition={{ type: "spring", stiffness: 260, damping: 28 }}
      className="fixed left-1/2 top-3 z-50 flex -translate-x-1/2 items-center justify-between rounded-full bg-(--glass-bg) bg-[url('/brand/navbar-grain.png')] p-1.5 shadow-(--glass-shadow) backdrop-blur-sm md:grid md:grid-cols-[1fr_auto] md:gap-3"
      style={{ borderRadius: "9999px", transformOrigin: "50% 50% 0px" }}
    >
      <div className="pointer-events-auto flex min-w-0 items-center">
        <Link
          aria-label="Cliploom home"
          className="group flex h-11 shrink-0 items-center gap-1 rounded-full px-2 md:px-4"
          href="/"
          onNavigate={() => selectTab("Home")}
        >
          <Image
            src="/brand/cliploom-logo.png"
            alt=""
            width={110}
            height={24}
            unoptimized
            className="shrink-0 brightness-0 dark:brightness-100"
          />
        </Link>

        <SlidingSelector options={tabs} value={activeTab} onSelect={selectTab} label="Sections" variant="navbar" />
      </div>

      <div className="pointer-events-auto hidden items-center justify-self-end gap-1 md:flex md:pr-1">
        <GithubLink />
        <ThemeToggle className={themeToggleClass} />
        <DashboardLink signedIn={signedIn} className="ml-1" />
      </div>

      <div className="flex shrink-0 items-center gap-1 md:hidden">
        <DashboardLink signedIn={signedIn} />
        <button
          type="button"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-menu"
          onClick={() => setIsMenuOpen((open) => !open)}
          className="pointer-events-auto flex size-10 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {isMenuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
        </button>
      </div>

      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            id="mobile-menu"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="absolute left-0 right-0 top-[calc(100%+0.65rem)] rounded-3xl bg-(--glass-bg) p-2 shadow-(--glass-shadow) backdrop-blur-sm md:hidden"
          >
            <SlidingSelector options={tabs} value={activeTab} onSelect={selectTab} label="Sections" variant="mobile" />
            <div className="mt-2 flex items-center gap-1 border-t border-(--glass-border) px-2 pt-2">
              <span className="mr-auto" />
              <GithubLink />
              <ThemeToggle className={themeToggleClass} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}
