import type { NextRequest } from "next/server";
import type { PublishDetails } from "@/lib/social/platforms";
import { jsonError, platformParam, providers, sameOrigin, storedVideoUrl, withAccount } from "@/lib/social/server";

// Sending the video to YouTube or TikTok happens inside this request.
export const maxDuration = 300;

const maxVideoBytes = 500 * 1024 * 1024;

function validDetails(value: unknown): value is PublishDetails {
  const details = value as PublishDetails | undefined;
  return Boolean(details) && typeof details?.caption === "string" && details.caption.length <= 5000;
}

/** Starts a post: YouTube finishes here; Instagram and TikTok return an id to follow with /status. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ platform: string }> }) {
  const platform = await platformParam(params);
  if (!platform || !sameOrigin(request)) return jsonError("Invalid request.", 403);
  const body = await request.json().catch(() => null);
  const url = storedVideoUrl(body?.video?.url);
  const size = body?.video?.size;
  if (!url || !Number.isSafeInteger(size) || size <= 0 || size > maxVideoBytes || !validDetails(body?.details)) {
    return jsonError("Invalid post.", 400);
  }
  return withAccount(request, platform, account => providers[platform].publish(account, { url, size }, body.details));
}
