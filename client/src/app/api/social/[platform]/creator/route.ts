import type { NextRequest } from "next/server";
import { jsonError, platformParam, providers, sameOrigin, withAccount } from "@/lib/social/server";

/** TikTok's creator_info: the creator's name and the privacy and interaction options they may choose. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ platform: string }> }) {
  const platform = await platformParam(params);
  if (!platform || !sameOrigin(request)) return jsonError("Invalid request.", 403);
  const creator = providers[platform].creator;
  if (!creator) return jsonError("Not available for this platform.", 404);
  return withAccount(request, platform, account => creator(account));
}
