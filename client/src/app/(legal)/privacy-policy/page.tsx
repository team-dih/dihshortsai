import Link from "next/link";
import { Contact, LegalDocument, PolicyLink } from "@/components/legal/legal-document";
import { legalMetadata } from "@/lib/legal";

export const metadata = legalMetadata("privacy");

export default function Page() {
  return (
    <LegalDocument
      page="privacy"
      introduction={
        <p>
          This policy explains how <strong>Cliploom</strong> handles information when you
          create a video, generate voiceovers or publish a short. It covers what stays
          in your browser, what we send to other services and how you can manage your data.
        </p>
      }
      summary={[
        ["Projects.", "Your browser saves your scripts, chat messages, media and editing preferences on this device."],
        ["AI scripts.", "When you generate a script, Groq receives your idea and chosen options to write it."],
        ["AI voices.", "When you generate speech, the selected voice service receives the text and voice settings needed to create the audio."],
        ["Social accounts.", "Connecting a channel lets you choose where to publish a finished video."],
        ["Shared files.", "Some publishing tools use a temporary public link. Anyone with that link can access the file while it’s available."],
        ["Your choices.", <>You can remove projects, disconnect channels or send questions to <Contact />.</>],
      ]}
      sections={[
        {
          id: "scope",
          title: "Who we are and how to contact us",
          clauses: [
            <>Cliploom provides a <Link href="/">short-form video editor</Link> for creating chat stories, narrated clips and other videos.</>,
            <>For privacy questions or requests about your information, contact <Contact />. Tell us which feature you used so we can identify the relevant records.</>,
          ],
        },
        {
          id: "data",
          title: "The personal data we process",
          table: (
            <table aria-label="Types and sources of personal data">
              <thead>
                <tr><th>Category</th><th>What it includes</th><th>Where it comes from</th></tr>
              </thead>
              <tbody>
                {[
                  ["Projects", "Project titles, participant names, profile images, messages, scripts, captions and video settings.", "You and the editor"],
                  ["Media", "Photos, music, gameplay footage, recorded audio, voiceovers and finished videos.", "You and generation tools"],
                  ["Voice settings", "The selected voice, narration text, speech controls and any ElevenLabs key you connect.", "You"],
                  ["Channels", "Account names, channel identifiers, access tokens, post descriptions and visibility settings.", "You and connected platforms"],
                  ["Technical data", "IP address, browser details, request times and errors that occur when loading or using the service.", "Your browser and our hosting service"],
                  ["Support", "Your contact information and any message, receipt or screenshot you choose to share.", "You"],
                ].map(([category, data, source]) => (
                  <tr key={category}><td>{category}</td><td>{data}</td><td>{source}</td></tr>
                ))}
              </tbody>
            </table>
          ),
          clauses: [],
        },
        {
          id: "browser",
          title: "Browser storage and cookies",
          clauses: [
            "Cliploom uses local storage and IndexedDB to reopen projects and load saved media. Other people using the same browser profile may be able to see your work.",
            "We use cookies to complete account connections. Encrypted cookies hold social account credentials and a connected ElevenLabs key so the server can make requests for you.",
          ],
        },
        {
          id: "voices",
          title: "AI scripts, voices and captions",
          clauses: [
            "When you use Generate with AI, we send your idea, the options you choose and, for chat stories, the contact’s name to Groq, which runs the model that writes the script. Avoid including private details about real people.",
            "Depending on your selection, Speechify or ElevenLabs processes your script to generate narration. Avoid including private details that you don’t need in the recording.",
            "Automatic captions use a transcription model that runs in your browser. Your device downloads the model to process the audio.",
          ],
        },
        {
          id: "channels",
          title: "Connected social accounts",
          clauses: [
            "When you connect YouTube, Instagram or TikTok, we use the permissions you grant to identify the destination, show available publishing options and submit posts you request.",
            <>Manage linked accounts in <Link href="/connections">Connections</Link>. You can also revoke access in the platform’s security settings. To remove an existing post, delete it on the platform where you published it.</>,
          ],
        },
        {
          id: "sharing",
          title: "Hosting and sharing video files",
          clauses: [
            "Publishing may require uploading a video to Vercel Blob so the destination platform can retrieve it. Treat the upload link as public until the file is removed.",
            "The destination receives your video, caption and selected post settings. Its privacy policy governs how it handles the published copy.",
          ],
        },
        {
          id: "retention",
          title: "Keeping and removing data",
          clauses: [
            <>Delete individual projects in <Link href="/projects">Projects</Link>. Clearing site data in your browser removes local projects, cached media and preferences. Save a copy of any finished video first.</>,
            <>For information held outside your browser, email <Contact /> to request access, correction or deletion. Please leave out passwords, API keys and full payment details.</>,
          ],
        },
        {
          id: "updates",
          title: "Changes to this policy",
          clauses: [
            <>We’ll update this page when our data practices change. For the rules that apply to creating and sharing content, see our <PolicyLink page="terms" />.</>,
          ],
        },
      ]}
    />
  );
}
