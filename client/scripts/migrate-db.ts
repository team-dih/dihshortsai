/**
 * Runs every .sql file in supabase/ against the database in DATABASE_URL, in name order.
 * The files are written to be safe to re-run. Usage: bun db:migrate
 */
import { SQL } from "bun";
import { readdir } from "node:fs/promises";
import { join } from "node:path";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Set DATABASE_URL in .env.local (Supabase > Connect > Session pooler connection string).");
  process.exit(1);
}

const dir = join(import.meta.dir, "..", "supabase");
const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
const db = new SQL(url);

try {
  for (const file of files) {
    await db.unsafe(await Bun.file(join(dir, file)).text());
    console.log(`✓ ${file}`);
  }
  // Tell the Supabase API about the new functions right away.
  await db.unsafe("notify pgrst, 'reload schema'");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await db.close();
}
