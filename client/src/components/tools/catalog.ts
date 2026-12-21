import { Crop, Eraser, FileAudio, Layers, Mic, RefreshCw, Scaling, Scissors, Video } from "lucide-react";

export const tools = [
  ["voice-studio", "Voice Studio", Mic, "Turn a script into a downloadable voiceover."],
  ["video-compressor", "Video Compressor", Video, "Reduce video size by setting a target video bitrate."],
  ["video-trimmer", "Video Trimmer", Scissors, "Keep just the section between two timestamps."],
  ["video-cropper", "Video Cropper", Crop, "Choose the area of the frame to keep."],
  ["video-to-audio", "Video to Audio", FileAudio, "Extract the main audio track as a WAV file."],
  ["video-resizer", "Video Resizer", Scaling, "Fit your video to new dimensions without stretching it."],
  ["video-converter", "Video Converter", RefreshCw, "Convert a clip to MP4 or WebM."],
  ["remove-background", "Remove Background", Eraser, "Remove a similar-colored backdrop from the edges of a photo and save a transparent PNG."],
  ["green-screen", "Green Screen", Layers, "Replace a key color in your video with a new color or image."],
] as const;

export type Tool = typeof tools[number][0];
export const toolLinks = tools.map(([slug, label, icon, hint]) => ({
  id: "/tools/" + slug, href: "/tools/" + slug, label, icon, hint,
}));
