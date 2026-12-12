"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SavePdfButton() {
  return (
    <Button
      variant="ghost"
      onClick={() => window.print()}
      title="Choose Save as PDF in the print dialog"
      className="mt-7 h-9 rounded-full bg-foreground/9 px-4 text-sm font-semibold text-foreground hover:bg-foreground/15 sm:h-9 print:hidden"
    >
      <Download /> Save as PDF
    </Button>
  );
}
