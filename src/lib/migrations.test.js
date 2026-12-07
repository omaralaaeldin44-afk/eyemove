import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { test } from "node:test";
import { createClient } from "@libsql/client";

test("migrations create video metadata and support CRUD", async () => {
  const client = createClient({ url: "file::memory:" });
  try {
    const directory = resolve("migrations");
    const files = (await readdir(directory)).filter((name) => /^\d+_.+\.sql$/.test(name)).sort();
    for (const file of files) {
      await client.executeMultiple(await readFile(resolve(directory, file), "utf8"));
    }

    const columns = await client.execute("PRAGMA table_info(videos)");
    const names = new Set(columns.rows.map((row) => row.name));
    for (const required of ["id", "title", "description", "video_url", "thumbnail_url", "category", "created_at", "updated_at"]) {
      assert.ok(names.has(required), `videos is missing ${required}`);
    }

    await client.execute({
      sql: `INSERT INTO users (id, email, password_salt, password_hash, created_at)
            VALUES (?, ?, ?, ?, ?)`,
      args: ["video-owner", "owner@example.test", "salt", "hash", "2026-01-01T00:00:00.000Z"],
    });
    await client.execute({
      sql: `INSERT INTO videos (id, title, description, video_url, thumbnail_url, category,
                created_by_user_id, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: ["video-1", "Lesson", "", "https://cdn.example/lesson.mp4", null, "training", "video-owner", "now", "now"],
    });
    await client.execute({
      sql: "UPDATE videos SET title = ?, updated_at = ? WHERE id = ?",
      args: ["Updated lesson", "later", "video-1"],
    });
    const updated = await client.execute({ sql: "SELECT title FROM videos WHERE id = ?", args: ["video-1"] });
    assert.equal(updated.rows[0].title, "Updated lesson");
    await client.execute({ sql: "DELETE FROM videos WHERE id = ?", args: ["video-1"] });
    const remaining = await client.execute("SELECT COUNT(*) AS count FROM videos");
    assert.equal(Number(remaining.rows[0].count), 0);
  } finally {
    await client.close();
  }
});
