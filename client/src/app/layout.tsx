import type { Metadata } from "next";
import { Inter_Tight } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/components/theme";
import { paletteScript } from "@/lib/palette-script";

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Cliploom",
  description: "Create and edit short-form video projects.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={cn("h-full font-normal antialiased", interTight.className, interTight.variable)}
    >
      {/* coss ui: `isolate` keeps page stacking contexts below portaled popups. */}
      <body className="relative flex min-h-full flex-col">
        {/* Applies the saved app colour scheme before first paint (Settings > Appearance). */}
        <Script id="app-palette" strategy="beforeInteractive">{paletteScript}</Script>
        <ThemeProvider><div className="relative isolate flex min-h-svh flex-1 flex-col">{children}</div></ThemeProvider>
      </body>
    </html>
  );
}
