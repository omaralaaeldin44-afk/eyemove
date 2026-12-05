import { createFileRoute } from "@tanstack/react-router";
import { createSession, getDb, hashPassword, normalizeEmail, sessionCookie } from "@/lib/auth.server";

export const Route = createFileRoute("/api/auth/login")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const db = getDb(context);
        if (!db) return Response.json({ error: "قاعدة البيانات غير مهيأة" }, { status: 503 });
        const body = await request.json().catch(() => null);
        const email = normalizeEmail(body?.email);
        const password = typeof body?.password === "string" ? body.password : "";
        const user = await db.prepare(
          "SELECT id, email, full_name, password_salt, password_hash FROM users WHERE email = ?",
        ).bind(email).first();
        if (!user) return Response.json({ error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" }, { status: 401 });
        const result = await hashPassword(password, user.password_salt);
        if (result.hash !== user.password_hash) {
          return Response.json({ error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" }, { status: 401 });
        }
        const token = await createSession(db, user.id);
        return Response.json({ user: { id: user.id, email: user.email, full_name: user.full_name || "" } }, {
          headers: { "Set-Cookie": sessionCookie(token) },
        });
      },
    },
  },
});
