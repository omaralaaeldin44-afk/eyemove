import { createClient } from "@libsql/client";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { serverEnv } from "./env.server.js";

let client;
let configuredUrl;

function getDatabaseUrl() {
  if (serverEnv.TURSO_DATABASE_URL) return serverEnv.TURSO_DATABASE_URL;
  if (serverEnv.VERCEL_ENV === "production") return "";
  return "file:./data/eyemove.db";
}

function createDatabaseClient() {
  const url = getDatabaseUrl();
  if (!url) return null;
  const isLocalFile = url.startsWith("file:");
  if (!isLocalFile && !serverEnv.TURSO_AUTH_TOKEN) return null;
  if (isLocalFile && url !== "file::memory:") {
    mkdirSync(dirname(resolve(url.slice("file:".length))), { recursive: true });
  }
  configuredUrl = url;
  return createClient({
    url,
    ...(serverEnv.TURSO_AUTH_TOKEN ? { authToken: serverEnv.TURSO_AUTH_TOKEN } : {}),
  });
}

function makeStatement(database, sql) {
  let args = [];
  const statement = {
    bind(...values) {
      args = values;
      return statement;
    },
    async first() {
      const result = await database.execute({ sql, args });
      return result.rows[0] ?? null;
    },
    async all() {
      const result = await database.execute({ sql, args });
      return { results: result.rows };
    },
    async run() {
      const result = await database.execute({ sql, args });
      return { meta: { changes: Number(result.rowsAffected ?? 0) } };
    },
    toLibsqlStatement() {
      return { sql, args };
    },
  };
  return statement;
}

export function getDb() {
  const url = getDatabaseUrl();
  if (!url || (!url.startsWith("file:") && !serverEnv.TURSO_AUTH_TOKEN)) return null;
  if (!client || configuredUrl !== url) client = createDatabaseClient();
  if (!client) return null;
  return {
    prepare: (sql) => makeStatement(client, sql),
    async batch(statements) {
      const results = await client.batch(statements.map((statement) => statement.toLibsqlStatement()), "write");
      return results.map((result) => ({ meta: { changes: Number(result.rowsAffected ?? 0) } }));
    },
    client,
  };
}
