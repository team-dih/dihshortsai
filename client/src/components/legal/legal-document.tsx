import type { ReactNode } from "react";
import Link from "next/link";
import { SavePdfButton } from "./save-pdf-button";
import { Card } from "@/components/ui/card";
import { FooterWordmark } from "@/components/marketing/footer-wordmark";
import { legalDetails as details, legalPages } from "@/lib/legal";
import styles from "./legal-document.module.css";

type PageKey = keyof typeof legalPages;

type Section = {
  id: string;
  title: string;
  table?: ReactNode;
  clauses: ReactNode[];
};

type DocumentProps = {
  page: PageKey;
  introduction: ReactNode;
  summaryTitle?: string;
  summary: [string, ReactNode][];
  sections: Section[];
};

export function PolicyLink({ page }: { page: PageKey }) {
  const { href, label } = legalPages[page];
  return <Link href={href}>{label}</Link>;
}

export function Contact() {
  return details.email
    ? <a href={`mailto:${details.email}`}>{details.email}</a>
    : <span>[support email]</span>;
}

function Contents({ sections }: { sections: Section[] }) {
  return (
    <nav aria-label="Contents" className="mt-10 print:hidden">
      <h2 className="text-xs tracking-[0.16em] uppercase">Contents</h2>
      <ol className="mt-4 grid gap-x-6 gap-y-2 text-sm tracking-[-0.035em] sm:grid-cols-2">
        {sections.map(({ id, title }, index) => (
          <li key={id}>
            <a className="flex hover:text-foreground" href={`#${id}`}>
              <span className="w-8 shrink-0 font-mono text-[13px]">{index + 1}</span>
              {title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function LegalDocument({ page, introduction, summaryTitle = "In brief", summary, sections }: DocumentProps) {
  const { label, href } = legalPages[page];
  return (
    <main className={styles.document}>
      <article className="mx-auto max-w-3xl px-5 pt-25 pb-10 sm:pt-30 sm:pb-16 min-[816px]:px-0 print:p-0">
        <header>
          <nav aria-label="Breadcrumb" className="mb-8 flex gap-2 text-sm print:hidden">
            <Link href="/">Cliploom</Link> / <a href="#legal">Legal</a> / <span aria-current="page">{label}</span>
          </nav>
          <h1 className="text-[2rem] leading-10 tracking-[-0.06em] sm:text-4xl">{label}</h1>
          <div className="mt-4 text-[13px] leading-5 tracking-[-0.03em]">
            <p>Version {details.version} · {details.effectiveDate ? `Effective ${details.effectiveDate}` : "Draft for review"}</p>
            <p>{details.operator} · AI video creation tools</p>
            <p>{details.address || <Contact />}</p>
          </div>
          <SavePdfButton />
        </header>

        <div className="mt-12 space-y-4 print:mt-5">{introduction}</div>
        <Card className="mt-10 gap-3 rounded-[20px] border-0 bg-muted p-6 text-inherit shadow-none before:hidden sm:p-8 print:mt-5 print:p-4">
          <h2 className="mb-1 text-sm font-semibold">{summaryTitle}</h2>
          {summary.map(([lead, text]) => (
            <p key={lead}><strong>{lead}</strong> {text}</p>
          ))}
        </Card>
        <Contents sections={sections} />

        {sections.map(({ id, title, table, clauses }, index) => (
          <section key={id} id={id} className="mt-16 scroll-mt-24 sm:mt-18 print:mt-7">
            <h2 className="mb-6 text-2xl tracking-[-0.055em] sm:text-3xl print:mb-3">
              <span className="text-[#999]">{index + 1}.</span> {title}
            </h2>
            {table}
            <ol className="space-y-4 print:space-y-2">
              {clauses.map((clause, i) => (
                <li key={i} className="flex">
                  <span className="w-11 shrink-0 font-mono text-sm leading-6 sm:w-13">{index + 1}.{i + 1}</span>
                  <p>{clause}</p>
                </li>
              ))}
            </ol>
          </section>
        ))}

        <nav id="legal" aria-label="Legal" className="mt-18 flex scroll-mt-24 flex-wrap gap-5 border-t border-border pt-6 text-sm print:hidden">
          {Object.values(legalPages).map(link => (
            <Link key={link.href} href={link.href} aria-current={href === link.href ? "page" : undefined}>
              {link.label}
            </Link>
          ))}
        </nav>
      </article>
      <FooterWordmark />
    </main>
  );
}
