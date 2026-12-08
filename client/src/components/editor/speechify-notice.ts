import { toastManager } from "@/components/ui/toast";

export function showSpeechifyNotice(action?: { label: string; onClick: () => void }) {
  toastManager.add({
    type: "warning",
    title: "Speechify is deprecated",
    description: "Use ElevenLabs for new voiceovers.",
    actionProps: action && { children: action.label, onClick: action.onClick },
  });
}
