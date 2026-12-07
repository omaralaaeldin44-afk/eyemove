import { createFileRoute } from "@tanstack/react-router";
import { createSession, getDb, hashPassword, normalizeEmail, parseCookies, sessionCookie } from "@/lib/auth.server";
import { createMfaToken, getMfaMethods, hashTrustedToken, phoneHint } from "@/lib/mfa.server";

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
        const factor = await db.prepare(
          "SELECT totp_enabled, phone_number, sms_enabled FROM mfa_factors WHERE user_id = ?",
        ).bind(user.id).first();
        const methods = getMfaMethods(factor);
        const trustedToken = parseCookies(request.headers.get("cookie")).eyemove_trusted;
        if (methods.length && trustedToken) {
          const trusted = await db.prepare(
            "SELECT user_id, expires_at FROM trusted_devices WHERE token_hash = ?",
          ).bind(await hashTrustedToken(trustedToken)).first();
          if (trusted?.user_id === user.id && new Date(trusted.expires_at).getTime() > Date.now()) {
            const token = await createSession(db, user.id);
            return Response.json({ user: { id: user.id, email: user.email, full_name: user.full_name || "" } }, {
              headers: { "Set-Cookie": sessionCookie(token, undefined, new URL(request.url).protocol === "https:") },
            });
          }
        }
        if (methods.length) {
          const mfaToken = await createMfaToken(db, user.id, "login");
          return Response.json({
            mfa_required: true,
            mfa_session_token: mfaToken,
            next_step: "verify",
            mfa_methods: methods,
            phone_hint: phoneHint(factor.phone_number),
          });
        }
        const token = await createSession(db, user.id);
        return Response.json({ user: { id: user.id, email: user.email, full_name: user.full_name || "" } }, {
          headers: { "Set-Cookie": sessionCookie(token, undefined, new URL(request.url).protocol === "https:") },
        });
      },
    },
  },
});
