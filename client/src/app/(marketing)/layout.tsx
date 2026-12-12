import { instrumentSerif } from "@/fonts/instrument-serif";
import { Navbar } from "@/components/marketing/navbar";
import { Footer } from "@/components/marketing/footer";
import { cn } from "@/lib/utils";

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
