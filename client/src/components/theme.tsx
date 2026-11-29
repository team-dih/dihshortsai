"use client";

import { Moon, Sun } from "lucide-react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import type { ReactNode } from "react";
import { SidebarMenuButton } from "@/components/ui/sidebar";

export function ThemeProvider({ children }: { children: ReactNode }) {
  return <NextThemesProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>{children}</NextThemesProvider>;
}

export function ThemeToggle() {
  const { setTheme } = useTheme();
  return (
    <>
      <SidebarMenuButton className="dark:hidden" tooltip={{ children: "Switch to dark theme", hidden: false }} aria-label="Switch to dark theme" onClick={() => setTheme("dark")}>
        <Moon aria-hidden="true" />
      </SidebarMenuButton>
      <SidebarMenuButton className="hidden dark:flex" tooltip={{ children: "Switch to light theme", hidden: false }} aria-label="Switch to light theme" onClick={() => setTheme("light")}>
        <Sun aria-hidden="true" />
      </SidebarMenuButton>
    </>
  );
}
