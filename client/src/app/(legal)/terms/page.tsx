import Link from "next/link";
import { Contact, LegalDocument, PolicyLink } from "@/components/legal/legal-document";
import { legalMetadata } from "@/lib/legal";

export const metadata = legalMetadata("terms");

export default function Page() {
  return (
    <LegalDocument
      page="terms"
      introduction={
        <>
          <p>These Terms of Service cover your use of <Link href="/">Cliploom</Link>, including the video editor, templates, AI voices, exports and tools for publishing to social platforms.</p>
          <p>Read these terms before using Cliploom. The summary highlights the main points. The numbered sections below explain them in detail.</p>
        </>
      }
      summaryTitle="Key terms at a glance"
      summary={[
        ["Your content.", "Use scripts, images, voices, music and gameplay that you have permission to include in your videos."],
        ["Plans and credits.", <>Check <Link href="/pricing">Pricing</Link> for the credits included in each plan and the total for your billing period.</>],
        ["AI output.", "Check generated speech, captions and visuals before you share a video."],
        ["Project backups.", "Your projects live in this browser. Export important videos before clearing site data."],
        ["Billing questions.", <>See our <PolicyLink page="refund" /> for help with a charge or a cancellation.</>],
      ]}
      sections={[
        {
          id: "service",
          title: "Using Cliploom",
          clauses: [
            "By using Cliploom, you agree to these terms. If you use the service for an organization, you need authority to agree on its behalf.",
            "Keep connected accounts and voice service keys secure. Disconnect accounts you no longer use, especially on shared devices.",
          ],
        },
        {
          id: "content",
          title: "Your content and permissions",
          clauses: [
            "You keep the rights you hold in the content you add. You give Cliploom permission to process, store and transmit that content as needed to create, preview, export and publish the videos you request.",
            "Get permission before using someone’s likeness, voice or private conversations. Check the license for each track, clip and image before using it commercially.",
          ],
        },
        {
          id: "conduct",
          title: "Acceptable use",
          clauses: [
            "Do not use Cliploom to impersonate people deceptively, harass others, expose private information or distribute unlawful material.",
            "Do not bypass usage limits, interfere with the service or access another person’s projects or accounts without permission.",
          ],
        },
        {
          id: "plans",
          title: "Plans, credits and payments",
          clauses: [
            <>The <Link href="/pricing">pricing page</Link> describes plan features and monthly credits. Check the full amount and billing interval before you confirm a purchase.</>,
            "Some actions use credits. Check the cost before generating new audio or rendering another version of a video.",
            <>For cancellations, missing credits and payment issues, see the <PolicyLink page="refund" />.</>,
          ],
        },
        {
          id: "ai",
          title: "AI-generated material",
          clauses: [
            "Generated voices may mispronounce words and captions may contain errors. Review the finished video for accuracy and obtain any permissions needed for its intended use.",
            "Follow the destination platform’s rules for disclosing synthetic or altered content.",
          ],
        },
        {
          id: "publishing",
          title: "Publishing to connected channels",
          clauses: [
            "When you submit a post, you authorize Cliploom to send the video and post details to the accounts you selected. Verify the destination and audience first.",
            "Each platform controls whether it accepts, displays or monetizes a video. Cliploom cannot guarantee views, reach or revenue.",
          ],
        },
        {
          id: "storage",
          title: "Project storage and availability",
          clauses: [
            <>Clearing your browser or changing devices can make projects unavailable. Keep copies of your source files and exports. Our <PolicyLink page="privacy" /> explains how storage works.</>,
            "Features may be unavailable during maintenance or when an external provider interrupts service. Check your channel before retrying a post that appears to have failed.",
          ],
        },
        {
          id: "contact",
          title: "Updates and contact",
          clauses: [
            <>We’ll post revised terms here with their effective date. Send questions about these terms or concerns about content to <Contact />.</>,
          ],
        },
      ]}
    />
  );
}
