import localFont from "next/font/local";

import { Navbar } from "@/components/marketing/navbar";
import { Footer } from "@/components/marketing/footer";
import { cn } from "@/lib/utils";

const instrumentSerif = localFont({
  src: [
    // Latin subsets (WOFF2) of the OFL originals; the roman keeps its full 400–900 weight axis.
    { path: "../../fonts/InstrumentSerif-Variable.woff2", weight: "400 900", style: "normal" },
    // Real italic glyphs (static 400) instead of the browser slanting the roman.
    { path: "../../fonts/InstrumentSerif-Italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-instrument-serif",
  display: "swap",
});

// `.marketing` switches the document to the landing palette (see globals.css).
export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <div className={cn("marketing flex flex-1 flex-col", instrumentSerif.variable)}>
      <Navbar />
      {children}
      <Footer />
    </div>
  );
}
