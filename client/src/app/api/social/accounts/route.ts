import type { NextRequest } from "next/server";
import { isPlatform, platforms, type AccountsResponse } from "@/lib/social/platforms";
import { credentials } from "@/lib/social/provider";
import { json, jsonError, providers, sameOrigin } from "@/lib/social/server";
import { forgetAccount, readAccount, sessionReady } from "@/lib/social/session";

/** Which platforms this server can post to, and the account connected for each (no tokens). */
export async function GET(request: NextRequest) {
  if (!sameOrigin(request)) return jsonError("Invalid request.", 403);
  const ready = sessionReady();
  const accounts = Object.fromEntries(platforms.map(platform => {
    const account = readAccount(request, platform);
    return [platform, {
      available: ready && Boolean(credentials(platform)),
      account: account ? { name: account.name, handle: account.handle, avatar: account.avatar } : null,
    }];
  })) as AccountsResponse;
  return json(accounts);
}

/** Disconnects one account: revokes the app's access where the platform allows it, then forgets it. */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return jsonError("Invalid request.", 403);
  const body = await request.json().catch(() => null);
  const platform = body?.platform;
  if (body?.action !== "disconnect" || !isPlatform(platform)) return jsonError("Invalid request.", 400);
  const account = readAccount(request, platform);
  const app = credentials(platform);
  if (account && app) await providers[platform].revoke?.(app, account).catch(() => undefined);
  const response = json({});
  forgetAccount(response, platform);
  return response;
}
