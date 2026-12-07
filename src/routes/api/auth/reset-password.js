import { createFileRoute } from "@tanstack/react-router";
import { getDb, hashPassword } from "@/lib/auth.server";

async function tokenHash(token) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export const Route = createFileRoute("/api/auth/reset-password")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const db = getDb();
        if (!db) return Response.json({ error: "قاعدة البيانات غير مهيأة" }, { status: 503 });
        const body = await request.json().catch(() => null);
        const token = typeof body?.token === "string" ? body.token : "";
        const password = typeof body?.password === "string" ? body.password : "";
        if (!/^[a-f0-9]{64}$/.test(token)) return Response.json({ error: "رابط إعادة التعيين غير صالح أو منتهي الصلاحية." }, { status: 400 });
        if (password.length < 8 || password.length > 1024) {
          return Response.json({ error: "كلمة المرور يجب أن تكون بين 8 و1024 حرفًا." }, { status: 400 });
        }

        const hash = await tokenHash(token);
        const reset = await db.prepare(
          "SELECT user_id, expires_at FROM password_reset_tokens WHERE token_hash = ?",
        ).bind(hash).first();
        if (!reset || new Date(reset.expires_at).getTime() <= Date.now()) {
          if (reset) await db.prepare("DELETE FROM password_reset_tokens WHERE token_hash = ?").bind(hash).run();
          return Response.json({ error: "رابط إعادة التعيين غير صالح أو منتهي الصلاحية." }, { status: 400 });
        }
        const credentials = await hashPassword(password);
        await db.batch([
          db.prepare("UPDATE users SET password_salt = ?, password_hash = ? WHERE id = ?")
            .bind(credentials.salt, credentials.hash, reset.user_id),
          db.prepare("DELETE FROM sessions WHERE user_id = ?").bind(reset.user_id),
          db.prepare("DELETE FROM password_reset_tokens WHERE user_id = ?").bind(reset.user_id),
        ]);
        return Response.json({ success: true });
      },
    },
  },
});
