import { createFileRoute } from "@tanstack/react-router";
import { serverEnv } from "@/lib/env.server";

const OAUTH_COOKIE = "eyemove_google_oauth";

function base64Url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function safeReturnTo(value, origin) {
  try {
    const target = new URL(value || "/app", origin);
    if (target.origin === origin) {
      const returnTo = `${target.pathname}${target.search}${target.hash}`;
      if (returnTo.length <= 1000) return returnTo;
    }
  } catch {
    return "/app";
  }
  return "/app";
}

export const Route = createFileRoute("/api/auth/google/start")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const currentUrl = new URL(request.url);
        const errorUrl = new URL("/login", currentUrl.origin);
        const returnTo = safeReturnTo(currentUrl.searchParams.get("returnTo"), currentUrl.origin);
        if (serverEnv.APP_BASE_URL) {
          const canonicalOrigin = new URL(serverEnv.APP_BASE_URL).origin;
          if (currentUrl.origin !== canonicalOrigin) {
            const canonicalStart = new URL("/api/auth/google/start", canonicalOrigin);
            canonicalStart.searchParams.set("returnTo", returnTo);
            return Response.redirect(canonicalStart, 302);
          }
        }

        const clientId = serverEnv.GOOGLE_CLIENT_ID;
        if (!clientId) {
          errorUrl.searchParams.set("authError", "google_not_configured");
          return Response.redirect(errorUrl, 302);
        }

        const secure = currentUrl.protocol === "https:";
        const state = base64Url(crypto.getRandomValues(new Uint8Array(32)));
        const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
        const challenge = base64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
        const redirectUri = new URL("/api/auth/google/callback", currentUrl.origin).href;
        const payload = base64Url(new TextEncoder().encode(JSON.stringify({ state, verifier, returnTo, redirectUri })));
        const googleUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
        googleUrl.search = new URLSearchParams({
          client_id: clientId,
          redirect_uri: redirectUri,
          response_type: "code",
          scope: "openid email profile",
          state,
          code_challenge: challenge,
          code_challenge_method: "S256",
          prompt: "select_account",
        });
        return new Response(null, {
          status: 302,
          headers: {
            Location: googleUrl.href,
            "Set-Cookie": `${OAUTH_COOKIE}=${payload}; Path=/; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}; Max-Age=600`,
          },
        });
      },
    },
  },
});
