import { createFileRoute } from "@tanstack/react-router";
import { createSession, getDb, hashPassword, normalizeEmail, sessionCookie } from "@/lib/auth.server";
import { notifyAdminOfNewRegistration } from "@/lib/mail.server";

export const Route = createFileRoute("/api/auth/register")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const db = getDb(context);
        if (!db) return Response.json({ error: "قاعدة البيانات غير مهيأة" }, { status: 503 });
        const body = await request.json().catch(() => null);
        const email = normalizeEmail(body?.email);
        const password = typeof body?.password === "string" ? body.password : "";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return Response.json({ error: "البريد الإلكتروني غير صالح" }, { status: 400 });
        }
        if (password.length < 8) {
          return Response.json({ error: "كلمة المرور يجب ألا تقل عن 8 أحرف" }, { status: 400 });
        }
        const existing = await db.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
        if (existing) return Response.json({ error: "يوجد حساب مسجل بهذا البريد بالفعل" }, { status: 409 });
        const { salt, hash } = await hashPassword(password);
        const id = crypto.randomUUID();
        await db.prepare(
          "INSERT INTO users (id, email, password_salt, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
        ).bind(id, email, salt, hash, new Date().toISOString()).run();
        await notifyAdminOfNewRegistration({ email });
        const token = await createSession(db, id);
        return Response.json({ user: { id, email } }, {
          headers: { "Set-Cookie": sessionCookie(token, undefined, new URL(request.url).protocol === "https:") },
        });
      },
    },
  },
});
