import Link from "next/link";
import { Contact, LegalDocument, PolicyLink } from "@/components/legal/legal-document";
import { legalMetadata } from "@/lib/legal";

export const metadata = legalMetadata("refund");

const paddleSupportUrl = "https://paddle.net/";
const cliploomDiscordUrl = "https://discord.gg/nWdxN2HyAk";

export default function Page() {
  return (
    <LegalDocument
      page="refund"
      introduction={
        <p>Paddle is the seller for Cliploom purchases made through Paddle checkout and handles billing, cancellations and refunds for those purchases.</p>
      }
      summary={[
        ["Billing periods.", <>Compare the monthly, quarterly and yearly options on our <Link href="/pricing">pricing page</Link>.</>],
        ["Cancellations.", <>Use <strong>Manage subscription</strong> in your Paddle confirmation email to stop future renewals.</>],
        ["Refunds and billing issues.", <>Use the support link on your Paddle receipt or contact <a href={paddleSupportUrl}>Paddle buyer support</a>.</>],
        ["Product support.", <>Get help with missing credits, failed voiceovers or failed exports by <a href={cliploomDiscordUrl}>joining the Cliploom Discord</a> or emailing <Contact />.</>],
      ]}
      sections={[
        {
          id: "billing",
          title: "Plans and billing periods",
          clauses: [
            "A monthly price shown for a longer plan is the monthly equivalent. Check the total for the entire billing period before confirming payment.",
            <>Keep your receipt so you can identify the plan, purchase date and amount. See the <PolicyLink page="terms" /> for details about using credits.</>,
          ],
        },
        {
          id: "cancellation",
          title: "How to cancel",
          clauses: [
            <>Open <strong>Manage subscription</strong> in your Paddle confirmation email and choose <strong>Cancel subscription</strong>. You can also request cancellation through <a href={paddleSupportUrl}>Paddle buyer support</a>.</>,
            "Cancellation takes effect at the end of your current billing period and stops future renewals.",
          ],
        },
        {
          id: "eligibility",
          title: "Refund eligibility and deadlines",
          clauses: [
            <>See <a href="https://www.paddle.com/legal/refund-policy">Paddle’s Refund Policy</a> for eligibility, request deadlines and processing times. Your statutory consumer rights still apply.</>,
          ],
        },
        {
          id: "request",
          title: "Refund requests and billing issues",
          clauses: [
            <>To request a refund, use the support link on your Paddle receipt or visit <a href={paddleSupportUrl}>Paddle buyer support</a> and select <strong>Request refund</strong>.</>,
            "For a duplicate or unrecognized charge, contact Paddle and include the dates, amounts and any receipt references you have.",
          ],
        },
        {
          id: "errors",
          title: "Missing credits and technical issues",
          clauses: [
            <>For missing credits, a failed voiceover or a failed export, report the issue on the <a href={cliploomDiscordUrl}>Cliploom Discord</a> or email <Contact />. Include the approximate time, the action you tried and any error message. If the issue persists, contact <a href={paddleSupportUrl}>Paddle buyer support</a> with the details and any response you received from Cliploom.</>,
            <>Use email if your report includes private account or project details. Remove private details from screenshots before posting them on Discord. Read our <PolicyLink page="privacy" /> for details about support messages.</>,
          ],
        },
      ]}
    />
  );
}
