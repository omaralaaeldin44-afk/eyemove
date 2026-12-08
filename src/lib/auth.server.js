import { getDb as getStandaloneDb } from "@/lib/db.server";

export function getDb() {
  return getStandaloneDb();
}

export function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

function parseCookies(cookieHeader = "") {
  return Object.fromEntries(
    (cookieHeader ?? "")
      .split(";")
      .map((part) => part.trim())
      .filter((part) => part && part.includes("="))
      .map((part) => {
        const index = part.indexOf("=");
        return [part.slice(0, index), part.slice(index + 1)];
      }),
  );
}

export async function getSessionUser(db, request) {
  const token = parseCookies(request.headers.get("cookie")).eyemove_session;
  if (!token) return null;
  const row = await db.prepare(
    `SELECT users.id, users.email, users.full_name, sessions.expires_at
     FROM sessions JOIN users ON users.id = sessions.user_id
     WHERE sessions.token = ?`,
  ).bind(token).first();
  if (!row || new Date(row.expires_at).getTime() <= Date.now()) {
    if (row) await db.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
    return null;
  }
  return { id: row.id, email: row.email, full_name: row.full_name || "" };
}
