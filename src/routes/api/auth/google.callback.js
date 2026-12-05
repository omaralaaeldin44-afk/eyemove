import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";
import { createSession, getDb, parseCookies, sessionCookie } from "@/lib/auth.server";

const OAUTH_COOKIE = "eyemove_google_oauth";
const CLEAR_OAUTH_COOKIE = `${OAUTH_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

function decodeBase64Url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  return new TextDecoder().decode(Uint8Array.from(atob(padded), (char) => char.charCodeAt(0)));
}

function loginRedirect(origin, code) {
  const url = new URL("/login", origin);
  url.searchParams.set("authError", code);
  return url;
}

function randomHex(bytes) {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export const Route = createFileRoute("/api/auth/google/callback")({
  server: {
    handlers: {
      GET: async ({ request, context }) => {
        const url = new URL(request.url);
        const fail = (code) => new Response(null, {
          status: 302,
          headers: {
            Location: loginRedirect(url.origin, code).href,
            "Set-Cookie": CLEAR_OAUTH_COOKIE,
          },
        });
        const clientId = env?.GOOGLE_CLIENT_ID;
        const clientSecret = env?.GOOGLE_CLIENT_SECRET;
        if (!clientId) return fail("google_client_id_missing");
        if (!clientSecret) return fail("google_client_secret_missing");
        if (url.searchParams.has("error")) return fail("google_cancelled");

        let oauth;
        try {
          const serialized = parseCookies(request.headers.get("cookie"))[OAUTH_COOKIE];
          if (!serialized) return fail("google_state_invalid");
          oauth = JSON.parse(decodeBase64Url(serialized));
        } catch {
          return fail("google_state_invalid");
        }
        if (!oauth.state || oauth.state !== url.searchParams.get("state") || !oauth.verifier || !oauth.redirectUri) {
          return fail("google_state_invalid");
        }

        const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            code: url.searchParams.get("code") || "",
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: oauth.redirectUri,
            grant_type: "authorization_code",
            code_verifier: oauth.verifier,
          }),
        });
        if (!tokenResponse.ok) return fail("google_exchange_failed");
        const tokens = await tokenResponse.json();
        const profileResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
          headers: { Authorization: `Bearer ${tokens.access_token}` },
        });
        if (!profileResponse.ok) return fail("google_profile_failed");
        const profile = await profileResponse.json();
        if (!profile.sub || !profile.email || profile.email_verified !== true) return fail("google_email_unverified");

        const db = getDb(context);
        if (!db) return fail("database_unavailable");
        let user = await db.prepare(
          "SELECT id, email, full_name FROM users WHERE google_sub = ?",
        ).bind(profile.sub).first();

        if (!user) {
          user = await db.prepare(
            "SELECT id, email, full_name FROM users WHERE email = ?",
          ).bind(profile.email.toLowerCase()).first();
          if (user) {
            await db.prepare("UPDATE users SET google_sub = ?, full_name = COALESCE(full_name, ?) WHERE id = ?")
              .bind(profile.sub, profile.name || null, user.id)
              .run();
          } else {
            const id = crypto.randomUUID();
            await db.prepare(
              `INSERT INTO users (id, email, password_salt, password_hash, created_at, google_sub, full_name)
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
            ).bind(
              id,
              profile.email.toLowerCase(),
              randomHex(16),
              randomHex(32),
              new Date().toISOString(),
              profile.sub,
              profile.name || null,
            ).run();
            user = { id, email: profile.email.toLowerCase(), full_name: profile.name || null };
          }
        }

        const token = await createSession(db, user.id);
        const target = new URL(oauth.returnTo, url.origin);
        if (target.origin !== url.origin) return fail("google_state_invalid");
        const headers = new Headers({ Location: target.href });
        headers.append("Set-Cookie", sessionCookie(token));
        headers.append("Set-Cookie", CLEAR_OAUTH_COOKIE);
        return new Response(null, {
          status: 302,
          headers,
        });
      },
    },
  },
});
