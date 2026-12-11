import { NextResponse, type NextRequest } from "next/server";
import { platformInfo } from "@/lib/social/platforms";
import { credentials } from "@/lib/social/provider";
import { platformParam, providers, redirectUri } from "@/lib/social/server";
import { randomToken, sessionReady, startFlow } from "@/lib/social/session";

/** Starts connecting an account: remembers the flow in a short-lived cookie, then sends the browser to the platform. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ platform: string }> }) {
  const platform = await platformParam(params);
  if (!platform) return new NextResponse("Unknown platform.", { status: 404 });
  const app = credentials(platform);
  if (!app || !sessionReady()) {
    return new NextResponse(`${platformInfo[platform].name} posting is not set up on this server yet.`, { status: 503 });
  }
  const popup = request.nextUrl.searchParams.get("mode") === "popup";
  const requested = request.nextUrl.searchParams.get("returnTo") ?? "/connections";
  // Only paths on this site, so the flow cannot be used to send people elsewhere.
  const returnTo = /^\/(?!\/)[^\\]*$/.test(requested) ? requested : "/connections";
  const state = randomToken();
  const response = NextResponse.redirect(providers[platform].authorizeUrl(app, redirectUri(request, platform), state));
  response.headers.set("Cache-Control", "no-store");
  startFlow(request, response, { platform, state, popup, returnTo });
  return response;
}
