import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/components/theme";

const geist = Geist({
  variable: "--font-geist-sans",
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
      className={cn("h-full font-normal antialiased", geist.className, geist.variable)}
    >
      {/* coss ui: `isolate` keeps page stacking contexts below portaled popups. */}
      <body className="relative flex min-h-full flex-col">
        <ThemeProvider><div className="relative isolate flex min-h-svh flex-1 flex-col">{children}</div></ThemeProvider>
      </body>
    </html>
  );
}
