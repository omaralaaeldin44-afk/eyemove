# EyeMove

EyeMove is a standalone TanStack Start application built with React 19 and plain JavaScript. It includes camera-based head tracking, Arabic communication and speech, games, training, AI chat, and a video library.

## Run locally

```bash
npm install
Copy-Item .env.example .env
npm run db:migrate
npm run dev
```

The app uses a local SQLite database at `data/eyemove.db` when `TURSO_DATABASE_URL` is unset. The first run applies the SQL files in `migrations/`. Never commit `.env` or the database file.

## Services and configuration

All secrets are server-side environment variables. Copy `.env.example` to `.env` for local work, or set the same values in Vercel project settings:

- **Database:** Turso in production (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`); SQLite locally.
- **AI:** Gemini (`GEMINI_API_KEY`, optional `GEMINI_MODEL`). Chat requires a signed-in user and returns an explicit Arabic error when not configured.
- **Sign-in:** Email/password is local to EyeMove. Google sign-in additionally needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`; register `/api/auth/google/callback` as an authorized redirect URI.
- **Email:** Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM`. Password-reset emails use these settings, and new-account notifications (email/password and Google sign-ups) are sent to `EYEMOVE_ADMIN_EMAIL`. Delivery failures are logged on the server; registration remains available.
- **MFA:** Authenticator apps work without an external provider. Set a private, persistent `MFA_ENCRYPTION_KEY` (at least 32 characters) to encrypt TOTP secrets at rest. SMS MFA uses Twilio; set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and either `TWILIO_FROM_NUMBER` or `TWILIO_MESSAGING_SERVICE_SID`.
- **Video storage:** Set S3-compatible credentials and `S3_PUBLIC_BASE_URL`. Uploads use short-lived presigned PUT URLs, so large files do not pass through Vercel functions. Configure bucket CORS to allow `PUT` from the app's origin and allow the `Content-Type` header.
- **Video administration:** `EYEMOVE_ADMIN_EMAIL` grants upload/edit/delete access to that signed-in account.

The `.env` file is ignored by Git. Never prefix a secret with `VITE_`.

## Database migrations and existing data

Run pending migrations against the configured database:

```bash
npm run db:migrate
```

This command targets local SQLite by default and Turso only when the Turso environment variables are set. Review `migrations/` before running it against production. The application does not migrate production automatically.

An existing Cloudflare D1 export is not imported automatically. Before importing it, create a backup of the target Turso database and validate the export against a disposable database; the export file must be available locally before it can be checked for schema compatibility. Do not point the app at production until user records and videos have been verified.

## Build and deploy to Vercel

```bash
npm run lint
npm run build
```

The Nitro Vercel preset writes the deployment output under `.vercel/output`. Import the repository into Vercel, use `npm run build`, set the production variables listed above, and deploy. Apply database migrations explicitly before switching production traffic.

## PWA installation

EyeMove includes a web app manifest and service worker. After deploying over HTTPS, users can install it from Chrome/Edge using the install prompt or the install card on the landing page and in Settings. On iOS Safari, use Share → Add to Home Screen.

## Head tracking and accessibility

- MediaPipe Face Landmarker runs in the browser; camera frames are not uploaded.
- Camera access requires permission and a secure origin (`localhost` is allowed). Complete the five-point calibration and validate all four directions on the tracking test screen.
- The eight-destination bottom navigation supports touch and head-pointer selection. The emergency page remains accessible from the home screen.
- Arabic speech uses included recordings for built-in phrases and the device's Arabic speech voice for custom text.

## Project layout

- `src/routes/` contains file-based routes and server API handlers.
- `src/lib/db.server.js` provides the Turso/SQLite adapter used by authentication, records, and video routes.
- `src/lib/ai.server.js` calls Gemini only on the server.
- `src/lib/storage.server.js` signs S3-compatible uploads and removes stored media.
- `migrations/` contains ordered SQLite-compatible schema migrations.

There is no `index.html`; TanStack Start renders the document from `src/routes/__root.jsx`.
