import { instrumentSerif } from "@/fonts/instrument-serif";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`marketing relative isolate flex flex-1 flex-col ${instrumentSerif.variable}`}>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[url('/brand/navbar-grain.png')] opacity-55 mask-[radial-gradient(ellipse_at_center,black,transparent_85%)] dark:opacity-70" />
      {children}
    </div>
  );
}
