import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { getDb } from "../src/lib/db.server.js";

const db = getDb();
if (!db) {
  throw new Error("قاعدة البيانات غير مهيأة. اضبط TURSO_DATABASE_URL وTURSO_AUTH_TOKEN في بيئة الإنتاج.");
}

await db.client.execute(`
  CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL
  )
`);

const migrationDirectory = resolve("migrations");
const migrationFiles = (await readdir(migrationDirectory))
  .filter((name) => /^\d+_.+\.sql$/.test(name))
  .sort();

for (const name of migrationFiles) {
  const existing = await db.client.execute({
    sql: "SELECT name FROM schema_migrations WHERE name = ?",
    args: [name],
  });
  if (existing.rows.length) continue;

  const sql = await readFile(resolve(migrationDirectory, name), "utf8");
  await db.client.executeMultiple(sql);
  await db.client.execute({
    sql: "INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)",
    args: [name, new Date().toISOString()],
  });
  console.log(`Applied ${name}`);
}
