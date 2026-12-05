# EyeMove — TanStack Start

EyeMove is built with [TanStack Start](https://tanstack.com/start), React 19 and plain JavaScript. Email/password accounts, Google sign-in and user records use Cloudflare D1. Communication speech uses the browser's Web Speech API and does not send phrase text to a speech-generation service.

## What is in the starter

| Route | File |
| --- | --- |
| `/` | `src/routes/index.jsx` — a placeholder home page, replaced by the app's own |

## Run locally

```bash
npm ci
npx wrangler d1 migrations apply eyemove-auth --local
npm run dev
```

The local app is available at `http://127.0.0.1:5173`. Google sign-in also needs a Google OAuth web client. For local development, create an ignored `.dev.vars` file with `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Add `http://127.0.0.1:5173/api/auth/google/callback` as an authorized redirect URI in Google Cloud.

The communication page includes 500 built-in Arabic phrases, search, favorites, recent phrases and a phrase composer. Speech stays on-device through the browser's Web Speech API; phrase text is never sent to a speech-generation service. A locally installed Arabic voice is required: if none is available, the app reports the problem and will not use a non-Arabic voice as a fallback. Install an Arabic text-to-speech voice in the operating system and reload the page.

## Build and publish

```bash
npm run build
```

Before deploying, create a Cloudflare D1 database, replace the placeholder `database_id` in `wrangler.jsonc`, apply migrations remotely, and configure `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` as Worker secrets. Add the deployed `/api/auth/google/callback` URL to the Google OAuth client.

There is no `index.html`: the HTML document is rendered on the server from `src/routes/__root.jsx`. The build runs through the [Cloudflare Vite plugin](https://developers.cloudflare.com/workers/vite-plugin/), so dev and build both execute server code in `workerd`.

## How the pieces fit

- **Pages** are files in `src/routes/`. A route's `loader` runs on the server for a document request and in the browser for a client navigation; `Route.useLoaderData()` gives the component the resolved data.
- **Authentication and user records** use the D1 binding `DB`. The server routes under `src/routes/api/auth/` issue HttpOnly session cookies; `/api/data/$entity` only allows a fixed set of user-owned record types and scopes each query to the session user.
- **Google sign-in** uses the OAuth authorization-code flow with PKCE. The client secret is read from the Cloudflare Worker environment and must never be exposed to browser code.
- **Server functions** are created with `createServerFn`. `src/start.js` retains Base44 middleware for the existing generated-speech integration; the app's login and user-record endpoints do not depend on Base44 authentication.
- **Server routes** (`src/routes/api/*.js`) handle browser requests and run in the Cloudflare Worker. Do not trust client-supplied user IDs: obtain the user from the session cookie and scope database reads and writes to that user.
- **Server-only code** lives in `*.server.js` files (TanStack refuses to bundle them for the browser).
- **Auth** is resolved client-side after hydration (`useAuth()`); the server reads the session from an HttpOnly cookie. User-specific pages use `ssr: false`.
- **Sign-in and gated pages** live in `src/components/auth/` and `src/routes/_authed/`.
- **Text-to-speech** uses browser `speechSynthesis`; Arabic voices are selected in the order Egyptian Arabic, Saudi Arabic, then any available Arabic voice. When no Arabic voice is installed, speech fails with an explicit message rather than using a non-Arabic voice.
- **AI**: TanStack AI is installed and runs on the Base44 AI gateway, with no API key and usage billed to the app's AI credits. `gatewayModel(context.getBase44())` in `src/lib/ai.server.js` builds the adapter; `AGENTS.md` has a streaming chat example (a server function plus `useChat`).
- **Caching**: the platform caches only what a route opts into via `headers()` (`Cache-Control: public, s-maxage=…`). Everything else is served fresh.
