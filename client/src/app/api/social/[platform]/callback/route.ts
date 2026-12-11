import { NextResponse, type NextRequest } from "next/server";
import { platformInfo, type Platform } from "@/lib/social/platforms";
import { credentials, SocialError } from "@/lib/social/provider";
import { platformParam, providers, redirectUri } from "@/lib/social/server";
import { clearFlow, readFlow, saveAccount } from "@/lib/social/session";

export const maxDuration = 30;

/** In a popup: tell the app's tab over a BroadcastChannel, then close. Otherwise go back where the flow started. */
function finish(request: NextRequest, popup: boolean, returnTo: string, platform: Platform | undefined, error?: string) {
  if (!popup) {
    const url = new URL(returnTo, process.env.APP_URL || request.nextUrl.origin);
    url.searchParams.set(error ? "social_error" : "connected", error ?? platform ?? "");
    return NextResponse.redirect(url, 303);
  }
  const name = platform ? platformInfo[platform].name : "Account";
  const message = { type: "social-connection", platform, error };
  const heading = error ? "Could not connect" : `${name} connected`;
  const body = error ?? "You can close this window.";
  const escape = (text: string) => text.replace(/[&<>"]/g, character => `&#${character.charCodeAt(0)};`);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(heading)}</title><style>body{margin:0;min-height:100dvh;display:grid;place-items:center;font:15px/1.5 system-ui,sans-serif;color:#18181b;background:#fafafa}
@media (prefers-color-scheme:dark){body{color:#fafafa;background:#09090b}}main{max-width:22rem;padding:24px;text-align:center}h1{font-size:17px;margin:0 0 4px}p{margin:0;opacity:.7}</style></head>
<body><main><h1>${escape(heading)}</h1><p>${escape(body)}</p></main><script>
try{const c=new BroadcastChannel("social-accounts");c.postMessage(${JSON.stringify(message).replace(/</g, "\\u003c")});c.close()}catch(e){}
setTimeout(function(){window.close()},${error ? 2500 : 600});</script></body></html>`;
  return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ platform: string }> }) {
  const platform = await platformParam(params);
  const query = request.nextUrl.searchParams;
  const flow = readFlow(request);
  // The flow cookie is cleared whatever happens next.
  const respond = (error?: string) => {
    const response = finish(request, flow?.popup ?? true, flow?.returnTo ?? "/connections", platform, error);
    clearFlow(response);
    return response;
  };

  if (!platform || !flow || flow.platform !== platform || !query.get("state") || query.get("state") !== flow.state) {
    return respond("This sign-in link expired. Start connecting again.");
  }
  if (query.get("error")) {
    const denied = query.get("error") === "access_denied" || query.get("error_reason") === "user_denied";
    return respond(denied ? "You cancelled the connection." : `${platformInfo[platform].name} did not allow the connection.`);
  }
  const app = credentials(platform);
  const code = query.get("code");
  if (!app || !code) return respond(`${platformInfo[platform].name} did not finish signing in. Try again.`);
  try {
    const account = await providers[platform].connect(app, redirectUri(request, platform), code);
    const response = respond();
    saveAccount(request, response, { platform, ...account });
    return response;
  } catch (cause) {
    return respond(cause instanceof SocialError ? cause.message : `Could not connect ${platformInfo[platform].name}. Try again.`);
  }
}
