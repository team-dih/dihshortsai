"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ReactNode } from "react";

// Keep this file free of UI imports: it is part of every page's bundle via the root layout.
export function ThemeProvider({ children }: { children: ReactNode }) {
  return <NextThemesProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>{children}</NextThemesProvider>;
}
