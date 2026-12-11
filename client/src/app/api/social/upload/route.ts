import { del } from "@vercel/blob";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import type { NextRequest } from "next/server";
import { connectedPlatforms, json, jsonError, sameOrigin, storedVideoUrl } from "@/lib/social/server";

/**
 * The rendered MP4 is parked in Vercel Blob for the few minutes it takes to post: Instagram fetches
 * it from its URL, and YouTube and TikTok receive it from the server. The browser uploads it directly
 * with a short-lived token, so the video never passes through a function's request size limit.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null) as HandleUploadBody | null;
  if (!body) return jsonError("Invalid request.", 400);
  if (!process.env.BLOB_READ_WRITE_TOKEN) return jsonError("Video storage for posting is not set up on the server (BLOB_READ_WRITE_TOKEN).", 503);
  try {
    return json(await handleUpload({
      body, request,
      onBeforeGenerateToken: async pathname => {
        // Only people who have connected an account may park a video, and only under social/.
        if (!sameOrigin(request) || !connectedPlatforms(request).length) throw new Error("Connect an account before posting.");
        if (!pathname.startsWith("social/") || !pathname.endsWith(".mp4")) throw new Error("Invalid video name.");
        return {
          allowedContentTypes: ["video/mp4"], maximumSizeInBytes: 500 * 1024 * 1024,
          addRandomSuffix: true, validUntil: Date.now() + 15 * 60_000,
        };
      },
    }));
  } catch (cause) {
    return jsonError(cause instanceof Error ? cause.message : "Could not prepare the upload.", 400);
  }
}

/** Removes the parked video once every platform has it. */
export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request) || !connectedPlatforms(request).length) return jsonError("Invalid request.", 403);
  const url = storedVideoUrl(request.nextUrl.searchParams.get("url"));
  if (!url) return jsonError("Invalid request.", 400);
  await del(url).catch(() => undefined);
  return json({});
}
