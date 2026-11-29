import type { NextRequest } from "next/server";

async function forwardSpeechRequest(request: NextRequest): Promise<Response> {
  const headers = new Headers();
  // Forward speech payload and CORS negotiation headers only.
  for (const name of ["content-type", "accept", "origin", "access-control-request-method", "access-control-request-headers"]) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }

  const upstreamUrl = new URL("/api/speech", process.env.API_SERVER_ORIGIN ?? "http://127.0.0.1:3001");
  upstreamUrl.search = request.nextUrl.search;
  const body = request.method === "GET" || request.method === "HEAD" ? undefined : await request.arrayBuffer();

  try {
    const upstream = await fetch(upstreamUrl, {
      method: request.method,
      headers,
      body,
      redirect: "manual",
      signal: request.signal,
    });
    const responseHeaders = new Headers(upstream.headers);
    for (const name of ["connection", "keep-alive", "transfer-encoding", "upgrade", "content-length"]) {
      responseHeaders.delete(name);
    }
    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: responseHeaders,
    });
  } catch {
    return Response.json({ error: "Speech service is temporarily unavailable." }, { status: 502 });
  }
}

export const GET = forwardSpeechRequest;
export const HEAD = forwardSpeechRequest;
export const POST = forwardSpeechRequest;
export const PUT = forwardSpeechRequest;
export const PATCH = forwardSpeechRequest;
export const DELETE = forwardSpeechRequest;
export const OPTIONS = forwardSpeechRequest;
