# ShadowSpeak

Shadow iconic movie scenes to practice spoken English. Subtitles stay in sync and highlight word by word (karaoke style). You can loop any line, then record a TikTok-style duet with your webcam. Accounts save progress, favorites and duets.

```
apps/
  web/        React + Vite + Tailwind + Framer Motion: landing page, practice app, auth screens
  backend/    Express modular monolith: auth · users · scenes · progress · favorites · recordings · storage · mail
  mobile/     (empty, TODO: Expo; its auth client is ready in packages/auth)
packages/
  shared/     Pure TS domain logic (VTT/SRT parser, cue sync, loop) + Zod API contracts (`@shadowspeak/shared/api`)
  db/         Prisma 7 schema, migrations, seed, Prisma client singleton (only the backend imports it)
  auth/       Better Auth server config factory + typed web/Expo clients (one place for plugins and user fields)
  ui-tokens/  Design tokens → Tailwind preset (web) and RN theme (mobile)
  config/     Shared tsconfig / eslint / prettier
```

**Rules:**
- Business logic (parsing, active cue/word at time *t*, loop behaviour) lives in `packages/shared`, never inside an app.
- The backend is the **only** auth server (Better Auth at `/api/auth/*`). Web and mobile are clients.
- Clients import DTO types from `@shadowspeak/shared/api`, never Prisma models.

## Setup

Requirements: Node ≥ 20 (22/24 LTS recommended; Prisma doesn't officially list Node 26 yet), pnpm 10 (`npm i -g pnpm`), Docker, and optionally **ffmpeg**.

```bash
pnpm install                                     # also generates the Prisma client
cp apps/backend/.env.example apps/backend/.env   # then set BETTER_AUTH_SECRET (npx auth secret)
cp apps/web/.env.example apps/web/.env
cp packages/db/.env.example packages/db/.env     # set SEED_ADMIN_PASSWORD
pnpm db:up        # Postgres 16, MinIO, Mailpit (docker compose)
pnpm db:migrate   # apply migrations
pnpm db:seed      # bucket + public scene media, the 3 demo scenes, the admin user
pnpm dev          # backend :4000 + web :5173 (Turborepo)
```

Open http://localhost:5173. Routes: `/` landing · `/scenes` · `/scene/:slug` · `/sign-in` · `/sign-up` · `/verify-email` · `/forgot-password` · `/reset-password` · `/onboarding` · `/account` · `/me/recordings` · `/me/progress` · `/admin/scenes` (admins) · `/privacy` · `/terms`.

### Scripts

| Script | What it does |
|---|---|
| `pnpm db:up` / `db:down` | Start / stop Postgres, MinIO and Mailpit |
| `pnpm db:migrate` | Create + apply a migration after editing `schema.prisma` (`prisma migrate dev`) |
| `pnpm db:deploy` | Apply migrations in production (`prisma migrate deploy`) |
| `pnpm db:generate` | Regenerate the Prisma client |
| `pnpm db:seed` | Idempotent seed (safe to re-run) |
| `pnpm db:studio` | Prisma Studio |
| `pnpm auth:generate` | Regenerate the Better Auth models in `schema.prisma` (run after changing plugins or user fields in `packages/auth`, then `pnpm db:migrate`) |
| `pnpm test` | Unit tests (shared logic, auth guards, streaks, queue, env validation) |
| `pnpm test:integration` | Starts a throwaway Postgres (port 5433) and runs the backend integration tests |
| `pnpm typecheck` · `pnpm lint` · `pnpm build` | |

### Local services

| Service | URL | Login |
|---|---|---|
| Mailpit (catches all dev email: verification, password reset) | http://localhost:8025 | none |
| MinIO console (S3 storage) | http://localhost:9001 | `minioadmin` / `minioadmin` |
| MinIO S3 API | http://localhost:9000 | same keys |
| Postgres | `localhost:5432` | `shadowspeak` / `shadowspeak`, db `shadowspeak` |
| Seeded admin | sign in at `/sign-in` | Set `SEED_ADMIN_EMAIL` to **your Google address**: signing in with Google links to that account, which the seed made an admin |

The official MinIO images are no longer published to public registries, so `docker-compose.yml` uses `pgsty/minio`, a maintained community build of the same server.

### Environment variables

Every app has its own `.env.example`. The backend validates its env with Zod at startup and exits with a readable list of problems if anything is missing or malformed. Blank values (`KEY=`) count as unset.

| App | Var | Default | Purpose |
|---|---|---|---|
| backend | `DATABASE_URL` | none | Postgres connection string |
| backend | `BETTER_AUTH_SECRET` | none | ≥ 32 random characters (`npx auth secret`). Signs cookies and tokens |
| backend | `BETTER_AUTH_URL` | none | Public URL of the auth server. **The web origin** (the browser reaches auth through the web's `/api` proxy) |
| backend | `WEB_URL` | none | Web origin: trusted origin (CSRF), CORS, email links |
| backend | `TRUSTED_ORIGINS` | | Extra trusted origins, comma-separated. `shadowspeak://` (mobile) is always trusted |
| backend | `EMAIL_PASSWORD_AUTH` | `false` | `false` = sign-in and sign-up are **"Continue with Google" only** (current setup). `true` turns the email + password forms (and their API) back on |
| backend | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | | Google sign-in; both or neither |
| backend | `RATE_LIMIT_STORAGE` · `RATE_LIMIT_ENABLED` | `database` · off in dev | Auth rate limiter (always on in production) |
| backend | `S3_ENDPOINT` · `S3_REGION` · `S3_BUCKET` · `S3_ACCESS_KEY_ID` · `S3_SECRET_ACCESS_KEY` · `S3_FORCE_PATH_STYLE` | MinIO | Storage (MinIO, Cloudflare R2 or AWS S3) |
| backend | `S3_PUBLIC_URL` | `<endpoint>/<bucket>` | Public base URL for `scenes/*` and `avatars/*` (CDN / public bucket) |
| backend | `MAIL_FROM` · `RESEND_API_KEY` · `SMTP_*` | Mailpit | Resend when `RESEND_API_KEY` is set, SMTP otherwise. Production requires one of them |
| backend | `FFMPEG_PATH` · `MAX_UPLOAD_MB` · `CONVERT_CONCURRENCY` | `ffmpeg` · `300` · `1` | Recordings |
| backend | `CORS_ORIGINS` | | Extra origins for clients calling the API directly |
| web | `BACKEND_URL` | `http://localhost:4000` | Where the Vite dev/preview server proxies `/api` |
| web | `VITE_SITE_URL` | `http://localhost:5173` | Canonical / Open Graph / sitemap URL. **Set it in production** |
| db | `DATABASE_URL`, `S3_*`, `SEED_ADMIN_*` | | Used by Prisma CLI and the seed |

### ffmpeg (optional, recommended)

Used for MP4 conversion (H.264/AAC), which TikTok and iOS prefer: saved recordings are converted by the backend's queue, and guests' local downloads go through `POST /api/recordings/convert`.

```bash
sudo apt install ffmpeg      # Debian/Ubuntu
brew install ffmpeg          # macOS
```

Without it, saved recordings are kept as uploaded (WebM) and guest conversion falls back to **ffmpeg.wasm** in the browser (slower; ~30 MB download the first time). Safari records MP4 natively.

## Authentication

Better Auth runs inside the backend at `/api/auth/*`. The web app talks only to its own origin: Vite (dev) or your reverse proxy (prod) forwards `/api/*` to the backend, so the session cookie is **first-party, httpOnly, `SameSite=Lax`** (and `Secure` with the `__Secure-` prefix in production).

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser (web origin)
  participant P as /api proxy (Vite / Caddy / nginx)
  participant A as Backend: Better Auth + API
  participant DB as Postgres
  participant M as Mail (Mailpit / Resend)

  B->>P: POST /api/auth/sign-up/email
  P->>A: forward (Origin checked against trustedOrigins)
  A->>DB: user + credential account + session
  A-->>M: verification email (link → /api/auth/verify-email)
  A-->>B: Set-Cookie session (httpOnly, SameSite=Lax)
  B->>P: GET /api/auth/verify-email?token=… (from the email)
  P->>A: verify → emailVerified = true
  A-->>B: 302 /verify-email?verified=1
  B->>P: POST /api/recordings (cookie)
  P->>A: requireVerified → getSession(headers) → req.auth
  A->>DB: create Recording
  A-->>B: presigned POST (15 min, size + type enforced)
  B->>B: upload file straight to S3/MinIO
```

- **Right now sign-in is Google only** (`EMAIL_PASSWORD_AUTH=false`). Set it to `true` to bring back everything below about email + password.
- **Email + password:** sign-up signs you in right away. Verification is required only to upload recordings. Forgot / reset password by email. Resetting signs out other sessions.
- **Google:** "Continue with Google" appears when `GOOGLE_CLIENT_*` are set. An existing password account with the same email is linked. Apple sign-in: TODO for the iOS release.
- **Sessions:** stored in Postgres, 30-day expiry, renewed daily while used. The cookie caches the session for 5 minutes, but API guards always re-check the database, so "Sign out of all devices" and account deletion take effect immediately.
- **Roles:** `user` / `admin` (Better Auth admin plugin). Admins manage scenes at `/admin/scenes`. Make someone an admin with the seed (`SEED_ADMIN_*`) or `npx auth create-admin`.
- **Guest mode:** anyone can watch and practice. After 10 s of practice the web app creates an anonymous session (anonymous plugin) to save progress. On sign-up or sign-in, `onLinkAccount` merges the guest's practice sessions, scene progress, streak days and favorites into the account (`ProgressService.mergeGuest`). Favorites and saving recordings require a real account.
- **Rate limiting:** Better Auth's limiter (Postgres-backed by default): 5 sign-ins/sign-ups per minute, 3 reset/verification emails per 5 minutes per IP. Always on in production.
- **Backend guards** (`apps/backend/src/modules/auth/guards.ts`): `requireAuth({ allowGuest })`, `requireVerified`, `requireRole("admin")`. They call `auth.api.getSession` with the request headers and attach `req.auth`.
- **Web route protection** (`components/auth/RequireAuth.tsx`): redirects to `/sign-in?next=…` and back after login (only same-site paths are accepted for `next`), then to `/onboarding` until the profile is set up. It's a UX layer: the backend enforces the same rules on every request.
- **Mobile:** `packages/auth/src/expo.ts` exports `createMobileAuthClient({ baseURL, storage: SecureStore })` (`@better-auth/expo` client + `expo-secure-store`, scheme `shadowspeak://`). `apps/mobile` is still empty.

### Setting up Google sign-in

1. Go to [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services** → **OAuth consent screen**. Choose *External*, fill in the app name and support email, and add the scopes `email`, `profile`, `openid`.
2. **Credentials** → **Create credentials** → **OAuth client ID** → *Web application*.
3. **Authorized JavaScript origins:** `http://localhost:5173` (and your production web origin).
4. **Authorized redirect URIs:** `http://localhost:5173/api/auth/callback/google` (production: `https://<your-domain>/api/auth/callback/google`). It's `<BETTER_AUTH_URL>/api/auth/callback/google`.
5. Put the client ID and secret in `apps/backend/.env` as `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` and restart the backend.

### Changing auth plugins or user fields

Edit `packages/auth/src/server.ts` (plugins) or `packages/auth/src/fields.ts` (user fields), then run `pnpm auth:generate` (updates the auth models in `packages/db/prisma/schema.prisma` and keeps the app models) and `pnpm db:migrate`.

## Data model

`packages/db/prisma/schema.prisma`. Auth tables (`user`, `session`, `account`, `verification`, `rateLimit`) come from the Better Auth CLI. App tables: `Scene`, `PracticeSession`, `SceneProgress` (unique per user + scene), `Recording`, `Favorite` (unique per user + scene), `DailyStreak` (minutes per user per local day). Every user-owned row cascades on user deletion and is indexed on its foreign keys and on `(userId, createdAt)`.

## Storage

One bucket, three prefixes:

| Prefix | Access | Contents |
|---|---|---|
| `scenes/<slug>/` | public read | subtitles, posters, uploaded scene videos |
| `avatars/<userId>/` | public read | profile photos |
| `recordings/<userId>/<id>/` | **private** | duet uploads and their MP4s, reachable only through signed URLs (≤ 15 min) |

Browsers upload straight to storage with **presigned POSTs**, whose signature enforces the content type and a size range; the backend never handles the bytes. `pnpm db:seed` creates the bucket and the public-read policy. On R2, make the two public prefixes public and allow CORS (GET, POST from your web origin) in the dashboard.

## Adding a scene

**Admin UI:** sign in as an admin → `/admin/scenes` → **New scene**. Enter the title, character, show, difficulty, duration and a YouTube link (or upload an MP4/WebM), and upload the subtitles (`.vtt`/`.srt`) and an optional poster. Scenes start as drafts. Publish when ready; a published scene must have a video.

**Seed:** add the files to `packages/db/seed/scenes/<slug>/` and an entry to `packages/db/seed/scenes.json`, then run `pnpm db:seed`. `video`/`poster`/`subtitles` are file names in that folder (uploaded to `scenes/<slug>/`) or absolute URLs (YouTube, CDN).

YouTube scenes play through the official embedded player. **Limitation:** a page can't capture a YouTube player's picture or sound, so duet recordings use tab capture in desktop Chrome/Edge and the poster elsewhere. For a full duet export everywhere, upload the clip as a video file.

### Word-level timing

Add WebVTT inline timestamps for exact karaoke timing:

```
00:00:01.000 --> 00:00:04.200
<v Ragnar>This <00:00:01.450>is <00:00:01.750>a <00:00:01.900>line.
```

Lines without them get estimated word timings: the line's duration is spread across its words, weighted by letter count.

## API

All routes are under `/api`, validated with Zod, and fail with `{ "error": { "code", "message" } }`.

| Method | Path | Access | |
|---|---|---|---|
| * | `/api/auth/*` | public | Better Auth (sign-up/in/out, verify, reset, sessions, Google, anonymous, admin) |
| GET | `/api/config` | public | `{ googleEnabled, maxUploadMb }` |
| GET | `/api/scenes`, `/api/scenes/:slug` | public | Published scenes |
| GET / PATCH / DELETE | `/api/me` | account (GET/DELETE: guests too) | Profile; DELETE removes the account, its data and its files |
| POST | `/api/me/onboarding` | account | Username, native language, English level |
| POST | `/api/me/avatar` | account | Presigned avatar upload |
| GET | `/api/me/stats` | guest+ | Streaks, minutes, scenes completed, last 30 days |
| POST | `/api/progress/sessions` | guest+ | Log practice (merges practiced lines, credits the streak) |
| GET / PUT | `/api/progress/scenes[/:sceneId]` | guest+ | Scene progress |
| GET / PUT / DELETE | `/api/favorites[/:sceneId]` | account | |
| POST | `/api/recordings` | verified | Create + presigned upload |
| POST | `/api/recordings/:id/complete` | verified | Verify the upload and queue MP4 conversion (also retries failed ones) |
| GET / DELETE | `/api/recordings[/:id]` | account (owner only) | |
| GET | `/api/recordings/:id/download` | account (owner only) | Signed URL, 5 min |
| GET / POST | `/api/recordings/capabilities`, `/api/recordings/convert` | public | Guest local MP4 conversion |
| * | `/api/admin/scenes[/:id][/media]` | admin | Scene CRUD + presigned media uploads |

MP4 conversion runs in an in-process queue (`CONVERT_CONCURRENCY` at a time). Jobs don't survive a restart: on startup, recordings left in `PROCESSING` are marked `FAILED` and the user can retry from `/me/recordings`.

## Web app

- **Player:** custom overlay controls, a scrubber with line tick marks, and 0.5× / 0.75× / 1× speed. `video.currentTime` is read on every `requestAnimationFrame` into a tiny external store. Only the components whose selected value changes re-render: the line list re-renders about once per line, the karaoke line every frame.
- **Script panel:** the current line is large with word-by-word fill, past lines are dimmed, and upcoming lines are muted. It auto-scrolls, pauses auto-scroll for 3 s after you scroll manually, and clicking a line seeks to it.
- **Loop line:** repeats 2/3/5/∞ times, with an optional pause after each repeat: Off, 1 s, 2 s, or Auto (as long as the line itself). During the pause a "Your turn" prompt appears.
- **Shortcuts:** `Space` play/pause · `←/→` previous/next line (← restarts the current line if you're more than 1 s into it) · `L` loop · `R` record.
- **Duet studio:** camera + mic (mirrored preview). Split 9:16 or picture-in-picture layout, composited on a 1080×1920 canvas at 30 fps with the karaoke subtitle burned in. Scene audio and mic are mixed with Web Audio. 3-2-1 countdown, start from the beginning or the selected line, auto-stop at the scene's end. Then preview, retake, download WebM / MP4, or (signed in, verified email) **Save to my library** with an upload progress bar.
- **Progress & favorites:** practice time, lines heard to the end and loop repetitions are saved every minute and when you leave; practiced lines get a check in the script, and the heart saves a favorite. `/me/progress` shows streaks and the last 30 days.
- **Graceful failures:** unsupported browsers get a list of what's missing. Denied permission, a busy camera, or a missing device each get a clear message. With no camera it records audio only (and vice versa). Safari falls back to MP4 recording.

## Known limitations (MVP)

- Recording draws on `requestAnimationFrame`, so it freezes if you switch tabs mid-take.
- Chrome's WebM recordings lack duration metadata, so they may not seek well in some players. The MP4 export fixes that.
- Wear headphones: echo cancellation doesn't reliably remove scene audio played through speakers.

## Production

1. Provision Postgres, an S3-compatible bucket (R2 / S3) and Resend (or SMTP).
2. Set the backend env (`NODE_ENV=production`, https `BETTER_AUTH_URL` = `WEB_URL` = your site, a fresh `BETTER_AUTH_SECRET`, storage, `RESEND_API_KEY`).
3. `pnpm db:deploy`, then `pnpm db:seed` once (bucket policy, scenes, first admin).
4. `pnpm build`. Run the backend with `node apps/backend/dist/index.js` and serve `apps/web/dist` as static files with an SPA fallback.
5. Serve both from **one origin**, proxying `/api` to the backend. Caddy:

```caddy
shadowspeak.app {
  handle /api/* {
    reverse_proxy localhost:4000
  }
  handle {
    root * /srv/shadowspeak/web
    try_files {path} /index.html
    file_server
  }
}
```

nginx equivalent: `location /api/ { proxy_pass http://127.0.0.1:4000; proxy_set_header Host $host; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto $scheme; }` plus `location / { try_files $uri /index.html; }`.

## Security checklist

- [x] No secrets in clients: the web bundle only knows `VITE_SITE_URL`; storage and auth secrets stay on the backend.
- [x] CSRF: Better Auth checks `Origin` against `trustedOrigins` (`WEB_URL`, `shadowspeak://`); cookies are `SameSite=Lax`, httpOnly, `Secure` in production.
- [x] Ownership checks on every user resource: queries are scoped by `userId`, so other users' recordings return 404.
- [x] Signed URLs expire in ≤ 15 minutes (uploads 15 min, downloads 5 min; clamped in `storage.ts`).
- [x] Upload limits: allowed mime types, declared size checked against `MAX_UPLOAD_MB`, and size range + content type enforced by the presigned POST signature, re-checked on `complete`.
- [x] Avatar URLs must point at the user's own `avatars/<id>/` prefix; scene media keys must stay under `scenes/<slug>/`.
- [x] Redirects after login only go to same-site paths (`safeNext`).
- [x] Rate-limited auth endpoints; passwords hashed with scrypt; email enumeration-safe reset flow.
- [x] Env validated at startup (fail fast); production requires https URLs and an email provider.

## Landing page

The landing page is part of the web app (`/`). Its sections are in `apps/web/src/components/landing/`, and its pages are `src/pages/LandingPage.tsx` and `LegalPage.tsx`. Every "Get started" button goes to `/scenes`, and "Watch demo" opens `/scene/who-wants-to-be-king` (both in `src/lib/routes.ts`).

- Social-preview tags, canonical URL and JSON-LD are static in `apps/web/index.html`, because crawlers don't run JS. `vite.config.ts` fills in `VITE_SITE_URL` and emits `robots.txt` and `sitemap.xml` on build.
- The app is a single-page app: in production, the host must serve `index.html` for unknown paths (SPA fallback) so `/scenes`, `/privacy` etc. load on refresh.
- Artwork lives in `apps/web/public/images/`. Each image ships as `<name>.webp` (1672 px) plus `-960` and `-640` copies, so browsers download only the size they need. `components/landing/Artwork.tsx` renders them, and each placement sets its own focal point with `position`:
  - `shadowspeak-castle-background`: hero background, video card, phone
  - `shadowspeak-first-scene-cta-background`: the "Your first scene is waiting" banner

  To replace an image, overwrite its three files at the same 16:9 aspect ratio.
- `public/og.jpg` is the social-share image (1200×630). It's a screenshot of the hero, so regenerate it if the hero changes.
- `/privacy` and `/terms` are placeholders. Replace them before launch.
