import { createFileRoute } from "@tanstack/react-router";
import { getDb, normalizeEmail } from "@/lib/auth.server";
import { serverEnv } from "@/lib/env.server";
import { createMailTransport } from "@/lib/mail.server";

async function tokenHash(token) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export const Route = createFileRoute("/api/auth/forgot-password")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const db = getDb();
        if (!db) return Response.json({ error: "قاعدة البيانات غير مهيأة" }, { status: 503 });
        const transport = createMailTransport();
        if (!transport) {
          return Response.json({ error: "إرسال رسائل استعادة كلمة المرور غير مهيأ. أضف إعدادات SMTP إلى الخادم." }, { status: 503 });
        }
        const body = await request.json().catch(() => null);
        const email = normalizeEmail(body?.email);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return Response.json({ error: "أدخل بريدًا إلكترونيًا صالحًا." }, { status: 400 });
        }

        const generic = { message: "إذا كان البريد مسجلًا، فستصلك رسالة برابط إعادة تعيين كلمة المرور." };
        const user = await db.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
        if (!user) return Response.json(generic);

        const rawToken = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");
        const hash = await tokenHash(rawToken);
        const createdAt = new Date().toISOString();
        const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
        await db.prepare("DELETE FROM password_reset_tokens WHERE user_id = ?").bind(user.id).run();
        await db.prepare(
          "INSERT INTO password_reset_tokens (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
        ).bind(hash, user.id, expiresAt, createdAt).run();

        const requestOrigin = new URL(request.url).origin;
        const origin = serverEnv.APP_BASE_URL || (serverEnv.NODE_ENV === "production" ? "" : requestOrigin);
        let baseUrl;
        try {
          baseUrl = new URL(origin);
        } catch {
          return Response.json({ error: "إعداد عنوان التطبيق العام APP_BASE_URL مطلوب على الخادم." }, { status: 503 });
        }
        if (serverEnv.NODE_ENV === "production" && baseUrl.protocol !== "https:") {
          return Response.json({ error: "إعداد عنوان التطبيق العام APP_BASE_URL مطلوب على الخادم." }, { status: 503 });
        }
        const resetUrl = new URL("/reset-password", baseUrl);
        resetUrl.searchParams.set("token", rawToken);
        try {
          await transport.sendMail({
            from: serverEnv.SMTP_FROM,
            to: email,
            subject: "إعادة تعيين كلمة مرور EyeMove",
            text: `لإعادة تعيين كلمة المرور، افتح هذا الرابط خلال 30 دقيقة:\n${resetUrl.href}`,
          });
        } catch (error) {
          await db.prepare("DELETE FROM password_reset_tokens WHERE token_hash = ?").bind(hash).run();
          console.error("EyeMove password reset email failed:", error);
          return Response.json({ error: "تعذّر إرسال رسالة الاستعادة. حاول مرة أخرى لاحقًا." }, { status: 502 });
        }
        return Response.json(generic);
      },
    },
  },
});
