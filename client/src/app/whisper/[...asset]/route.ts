import { readFile, stat } from "node:fs/promises";
import path from "node:path";

export async function GET(request: Request, { params }: { params: Promise<{ asset: string[] }> }) {
  const file = (await params).asset.join("/");
  // Preserve the package's paths so its relative import and worker URL resolve.
  if (file !== "dist/esm/index.mjs" && file !== "main.js") {
    return new Response(null, { status: 404 });
  }

  const filename = path.join(process.cwd(), "node_modules", "@remotion", "whisper-web", file);
  const { size, mtimeMs } = await stat(filename);
  const tag = `"${size}-${mtimeMs}"`;
  const headers = {
    "Cache-Control": "public, no-cache",
    "Content-Type": "text/javascript; charset=utf-8",
    ETag: `W/${tag}`,
  };
  const validators = request.headers.get("if-none-match")?.split(",") ?? [];
  if (validators.some(value => value.trim() === "*" || value.trim().replace(/^W\//, "") === tag)) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(await readFile(filename), { headers });
}
