import { createFileRoute } from "@tanstack/react-router";
import { clearSessionCookie, getDb, SESSION_COOKIE, parseCookies } from "@/lib/auth.server";

export const Route = createFileRoute("/api/auth/logout")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const db = getDb(context);
        if (db) {
          const token = parseCookies(request.headers.get("cookie"))[SESSION_COOKIE];
          if (token) await db.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
        }
        return Response.json({ success: true }, {
          headers: { "Set-Cookie": clearSessionCookie(new URL(request.url).protocol === "https:") },
        });
      },
    },
  },
});
