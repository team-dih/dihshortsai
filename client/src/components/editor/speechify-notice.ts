import { toast } from "sonner";

export function showSpeechifyNotice(action?: { label: string; onClick: () => void }) {
  toast.warning("Speechify is deprecated", {
    description: "Use ElevenLabs for new voiceovers.",
    action,
  });
}
