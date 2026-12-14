import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export const createButtonClass = "group inline-flex items-center justify-between rounded-full border border-blue-400 bg-blue-600 bg-[url('/brand/navbar-grain.png')] font-medium text-white shadow-[inset_0_1px_1px_#ffffff45,0_6px_20px_-6px_#2563eb99] transition-colors hover:bg-blue-700";

export function CreateLink({ children, compact = false }: { children: string; compact?: boolean }) {
  return (
    <Link
      href="/templates"
      className={cn(
        createButtonClass,
        compact
          ? "mt-2 w-full gap-2 py-1.5 pr-1.5 pl-4 text-sm"
          : "gap-4 py-2 pr-2 pl-5 sm:pl-6",
      )}
    >
      {children}
      <span className={cn("grid shrink-0 place-items-center rounded-full bg-white text-blue-600", compact ? "size-7" : "size-8 sm:size-9")}>
        <ArrowRight aria-hidden className="size-4 motion-safe:transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
