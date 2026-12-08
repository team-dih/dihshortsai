import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET(_request: Request, { params }: { params: Promise<{ asset: string[] }> }) {
  const file = (await params).asset.join("/");
  // Preserve the package's paths so its relative import and worker URL resolve.
  if (file !== "dist/esm/index.mjs" && file !== "main.js") {
    return new Response(null, { status: 404 });
  }

  const source = await readFile(path.join(process.cwd(), "node_modules", "@remotion", "whisper-web", file), "utf8");
  return new Response(source, {
    headers: { "Content-Type": "text/javascript; charset=utf-8" },
  });
}
