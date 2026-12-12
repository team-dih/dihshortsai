import type { ReactNode } from "react";
import { Navbar } from "@/components/marketing/navbar";

export default function LegalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="marketing">
      <div className="print:hidden">
        <Navbar />
      </div>
      {children}
    </div>
  );
}
