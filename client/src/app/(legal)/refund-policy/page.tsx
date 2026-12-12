import Link from "next/link";
import { Contact, LegalDocument, PolicyLink } from "@/components/legal/legal-document";
import { legalDetails, legalMetadata } from "@/lib/legal";

export const metadata = legalMetadata("refund");

export default function Page() {
  return (
    <LegalDocument
      page="refund"
      introduction={
        <p>This policy explains how <strong>Cliploom</strong> handles subscription cancellations, refund requests and issues with credits. It also explains what information to send if you see a charge you don’t recognize.</p>
      }
      summary={[
        ["Billing periods.", <>Compare the monthly, quarterly and yearly options on our <Link href="/pricing">pricing page</Link>.</>],
        ["Cancellations.", "Tell us if you want to stop future renewals. Mention any past payment you also want us to review."],
        ["Missing credits.", "Include the project name and the approximate time of the failed action."],
        ["Refund requests.", <>Send your receipt reference and a description of the problem to <Contact />.</>],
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
            <>Check the subscription instructions on your receipt. If you need help stopping a renewal, contact <Contact /> with the email used for the purchase and the plan name.</>,
            "Deleting a project or disconnecting a social account leaves billing unchanged. If you also want a past charge reviewed, identify that payment in your message.",
          ],
        },
        {
          id: "eligibility",
          title: "Refund eligibility and deadlines",
          clauses: [
            legalDetails.refundEligibility || "[Add eligibility rules for first purchases, renewals and used credits.]",
            legalDetails.refundWindow || "[Add the request deadline and when it starts.]",
            "This policy does not limit any rights you have under applicable law.",
          ],
        },
        {
          id: "errors",
          title: "Duplicate charges and missing credits",
          clauses: [
            "If you see two charges for the same purchase, include the dates, amounts and receipt references for both transactions.",
            "If a voiceover or video export failed after credits were deducted, include the project name, the action you tried and any error message. Remove private details from screenshots.",
          ],
        },
        {
          id: "request",
          title: "Requesting a refund",
          clauses: [
            <>Email <Contact /> from the address associated with your purchase. Include the receipt reference, date, amount, currency and reason for your request.</>,
            <>Leave out full card numbers, security codes, passwords and API keys. Read our <PolicyLink page="privacy" /> for details about support messages.</>,
          ],
        },
        {
          id: "processing",
          title: "Approved refunds",
          clauses: [
            legalDetails.refundTiming || "[Add the refund method and expected processing time.]",
          ],
        },
      ]}
    />
  );
}
