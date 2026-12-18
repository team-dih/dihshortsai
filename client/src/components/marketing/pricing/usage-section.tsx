import type { ReactNode } from "react";
import { Reveal } from "@/components/marketing/reveal";
import { StatusBadge } from "@/components/marketing/template-screen";
import { creditCosts, formatCredits, plans, videoCredits, videoEstimates } from "@/lib/pricing";
import { templates } from "@/lib/template-catalog";

const isAvailable = (slug: string) => templates.find((t) => t.slug === slug)?.status === "available";

const headCell = "px-5 py-4 font-semibold text-foreground sm:px-6";
const bodyCell = "px-5 py-3.5 sm:px-6";

function TableCard({ title, description, children }: { title: string; description: ReactNode; children: ReactNode }) {
  return (
    <Reveal className="flex flex-col items-center">
      <h2 className="text-center text-2xl font-medium text-foreground sm:text-3xl">{title}</h2>
      <p className="mt-3 max-w-xl text-center text-[15px] leading-relaxed text-foreground/70">{description}</p>
      <div className="panel-frame mt-8 w-full">
        <div className="overflow-x-auto border bg-card px-1 sm:px-2">
          {children}
        </div>
      </div>
    </Reveal>
  );
}

export function UsageSection() {
  return (
    <section id="usage" className="section-container scroll-mt-28 flex flex-col gap-20 pt-4 md:gap-28">
      <TableCard
        title="How many videos can I create with each plan?"
        description={
          <>
            Estimates for <em>1-minute videos</em> with an AI script, Speechify voiceover and one export. Would You Rather
            is narrated with your own ElevenLabs key.
          </>
        }
      >
        <table className="w-full min-w-[32rem] text-left text-[15px]">
          <caption className="sr-only">Approximate one-minute videos per month on each plan</caption>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className={headCell}>Video type</th>
              {plans.map((plan) => (
                <th key={plan.id} scope="col" className={`${headCell} text-right`}>{plan.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {videoEstimates.map((video) => (
              <tr key={video.name} className="border-b border-border/60 last:border-0">
                <th scope="row" className={`${bodyCell} font-normal text-foreground/85`}>
                  <span className="flex flex-wrap items-center gap-2">
                    {video.name}
                    {!isAvailable(video.template) && <StatusBadge status="coming-soon" />}
                  </span>
                </th>
                {plans.map((plan) => (
                  <td key={plan.id} className={`${bodyCell} text-right font-semibold text-foreground tabular-nums`}>
                    {Math.floor(plan.creditsPerMonth / videoCredits(video)).toLocaleString("en-US")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>

      <TableCard
        title="Credit cost breakdown"
        description="What each service costs. You only pay for the part you use, rounded up to a whole credit."
      >
        <table className="w-full min-w-[32rem] text-left text-[15px]">
          <caption className="sr-only">Credit cost of each service</caption>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className={headCell}>Service</th>
              <th scope="col" className={headCell}>Unit description</th>
              <th scope="col" className={`${headCell} text-right`}>Cost per unit</th>
            </tr>
          </thead>
          <tbody>
            {creditCosts.map((cost) => (
              <tr key={cost.id} className="border-b border-border/60 last:border-0">
                <th scope="row" className={`${bodyCell} font-normal text-foreground/85`}>
                  <span className="flex flex-wrap items-center gap-2">
                    {cost.service}
                    {!cost.available && <StatusBadge status="coming-soon" />}
                  </span>
                </th>
                <td className={`${bodyCell} text-foreground/85 first-letter:uppercase`}>{cost.unit}</td>
                <td className={`${bodyCell} text-right font-semibold whitespace-nowrap text-foreground tabular-nums`}>
                  {cost.credits ? formatCredits(cost.credits) : "Free"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableCard>
    </section>
  );
}
