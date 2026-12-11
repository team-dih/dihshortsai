import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import type { Platform } from "./platforms";

/**
 * Connected accounts live in encrypted, httpOnly cookies scoped to /api/social, like the
 * ElevenLabs key: this app has no user database, and the browser never sees a token.
 */

export type StoredAccount = {
  platform: Platform;
  /** The id posts are made under: channel id, Instagram user id or TikTok open_id. */
  id: string;
  name: string;
  handle?: string;
  avatar?: string;
  accessToken: string;
  refreshToken?: string;
  /** When the access token expires, in ms. */
  expiresAt: number;
  /** When the access token was issued, in ms (Instagram tokens refresh only after a day). */
  issuedAt: number;
};

type OAuthFlow = { platform: Platform; state: string; popup: boolean; returnTo: string; codeVerifier?: string };

const cookiePath = "/api/social";
const flowCookie = "social_oauth";
const accountCookie = (platform: Platform) => `social_${platform}`;
const localSecret = randomBytes(32);

function secret() {
  const configured = process.env.SOCIAL_SESSION_SECRET;
  if (configured && /^[a-f0-9]{64}$/i.test(configured)) return Buffer.from(configured, "hex");
  // Locally a per-process key is enough; deployed, a missing or malformed secret is an error.
  return configured || process.env.VERCEL ? undefined : localSecret;
}

export function sessionReady() {
  return Boolean(secret());
}

function seal(value: unknown) {
  const key = secret();
  if (!key) throw new Error("Configure SOCIAL_SESSION_SECRET (64 hex characters) on the server.");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
}

function unseal<T>(value: string | undefined): T | undefined {
  const key = secret();
  if (!value || !key) return;
  try {
    const buffer = Buffer.from(value, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key, buffer.subarray(0, 12));
    decipher.setAuthTag(buffer.subarray(12, 28));
    return JSON.parse(Buffer.concat([decipher.update(buffer.subarray(28)), decipher.final()]).toString("utf8")) as T;
  } catch {
    return;
  }
}

const secure = (request: NextRequest) => request.nextUrl.protocol === "https:" || Boolean(process.env.VERCEL);

export function readAccount(request: NextRequest, platform: Platform) {
  const account = unseal<StoredAccount>(request.cookies.get(accountCookie(platform))?.value);
  return account?.platform === platform ? account : undefined;
}

export function saveAccount(request: NextRequest, response: NextResponse, account: StoredAccount) {
  response.cookies.set(accountCookie(account.platform), seal(account), {
    httpOnly: true, secure: secure(request), sameSite: "strict", path: cookiePath, maxAge: 60 * 60 * 24 * 365,
  });
}

export function forgetAccount(response: NextResponse, platform: Platform) {
  response.cookies.delete({ name: accountCookie(platform), path: cookiePath });
}

/** The OAuth round trip: lax, because the provider sends the browser back with a cross-site navigation. */
export function startFlow(request: NextRequest, response: NextResponse, flow: OAuthFlow) {
  response.cookies.set(flowCookie, seal(flow), {
    httpOnly: true, secure: secure(request), sameSite: "lax", path: cookiePath, maxAge: 10 * 60,
  });
}

export const readFlow = (request: NextRequest) => unseal<OAuthFlow>(request.cookies.get(flowCookie)?.value);

export function clearFlow(response: NextResponse) {
  response.cookies.delete({ name: flowCookie, path: cookiePath });
}

export const randomToken = () => randomBytes(32).toString("base64url");
