import { NextResponse, type NextRequest } from "next/server";
import { instagram } from "./instagram";
import { isPlatform, platforms, type Platform } from "./platforms";
import { credentials, SocialError, type Provider } from "./provider";
import { forgetAccount, readAccount, saveAccount, type StoredAccount } from "./session";
import { tiktok } from "./tiktok";
import { youtube } from "./youtube";

export const providers: Record<Platform, Provider> = { youtube, instagram, tiktok };

const headers = { "Cache-Control": "no-store" };

export function jsonError(message: string, status: number, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { headers, status });
}

export const json = (body: unknown) => NextResponse.json(body, { headers });

/** API calls come from this app's own pages: cross-site requests and plain form posts are refused. */
export function sameOrigin(request: NextRequest) {
  return request.headers.get("x-social") === "1" && request.headers.get("sec-fetch-site") !== "cross-site";
}

export async function platformParam(params: Promise<{ platform: string }>): Promise<Platform | undefined> {
  const { platform } = await params;
  return isPlatform(platform) ? platform : undefined;
}

/** The callback address registered with each platform. APP_URL pins it behind proxies and tunnels. */
export function redirectUri(request: NextRequest, platform: Platform) {
  const origin = process.env.APP_URL?.replace(/\/+$/, "") || request.nextUrl.origin;
  return `${origin}/api/social/${platform}/callback`;
}

export const connectedPlatforms = (request: NextRequest) => platforms.filter(platform => readAccount(request, platform));

/**
 * Runs `work` with a usable account (tokens refreshed first when needed), then saves refreshed
 * tokens on the response. An account that stopped working is forgotten, so the page offers Connect.
 */
export async function withAccount(request: NextRequest, platform: Platform, work: (account: StoredAccount) => Promise<unknown>) {
  const app = credentials(platform);
  let account = readAccount(request, platform);
  if (!app) return jsonError("Posting to this platform is not set up on the server.", 503);
  if (!account) return jsonError("Connect this account first.", 401, { reconnect: true });
  let refreshed = false;
  try {
    const tokens = await providers[platform].refresh(app, account);
    if (tokens) {
      account = { ...account, ...tokens };
      refreshed = true;
    }
    const response = json(await work(account));
    if (refreshed) saveAccount(request, response, account);
    return response;
  } catch (cause) {
    const error = cause instanceof SocialError ? cause : new SocialError("Something went wrong. Try again.", 500);
    const response = jsonError(error.message, error.status, error.reconnect ? { reconnect: true } : undefined);
    if (error.reconnect) forgetAccount(response, platform);
    else if (refreshed) saveAccount(request, response, account);
    return response;
  }
}

/** Only videos this app parked in its own Blob store may be fetched or deleted by the server. */
export function storedVideoUrl(value: unknown) {
  if (typeof value !== "string") return;
  try {
    const url = new URL(value);
    const ok = url.protocol === "https:" && url.hostname.endsWith(".public.blob.vercel-storage.com")
      && url.pathname.startsWith("/social/") && !url.search && !url.username;
    return ok ? url.href : undefined;
  } catch {
    return;
  }
}
