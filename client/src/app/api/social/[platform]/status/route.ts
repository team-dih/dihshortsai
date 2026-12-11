import type { NextRequest } from "next/server";
import { jsonError, platformParam, providers, sameOrigin, withAccount } from "@/lib/social/server";

export const maxDuration = 30;

/** Follows a post that is still processing (Instagram publishes it here once the Reel is ready). */
export async function POST(request: NextRequest, { params }: { params: Promise<{ platform: string }> }) {
  const platform = await platformParam(params);
  if (!platform || !sameOrigin(request)) return jsonError("Invalid request.", 403);
  const body = await request.json().catch(() => null);
  const status = providers[platform].status;
  if (!status || typeof body?.id !== "string" || !/^[\w.-]{1,200}$/.test(body.id)) return jsonError("Invalid request.", 400);
  const username = typeof body.username === "string" && /^[\w.]{1,64}$/.test(body.username) ? body.username : undefined;
  return withAccount(request, platform, account => status(account, body.id, username));
}
