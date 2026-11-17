# ShadowSpeak

Shadow iconic movie scenes to practice spoken English. Subtitles stay in sync and highlight word by word (karaoke style). You can loop any line, then record a TikTok-style duet with your webcam.

```
apps/
  web/        React + Vite + Tailwind (shadcn-style) + Framer Motion: the practice app
  backend/    Express modular monolith: scenes · media · recordings
  landing/    Astro static marketing page (SEO, sitemap, OG image), separate deploy
  mobile/     (empty, TODO: Expo)
packages/
  shared/     Pure TS domain logic: types, VTT/SRT parser, cue sync, loop state machine (+ tests)
  ui-tokens/  Design tokens → Tailwind preset (web) and RN theme (mobile)
  config/     Shared tsconfig / eslint / prettier
```

**Rule:** business logic (parsing, active cue/word at time *t*, loop behaviour, future scoring) lives in `packages/shared`, never inside an app. That's what lets the mobile app reuse it unchanged.

## Setup

Requirements: Node ≥ 20, pnpm 10 (`npm i -g pnpm`; Node 26 no longer ships corepack), and optionally **ffmpeg**.

```bash
pnpm install
cp apps/backend/.env.example apps/backend/.env   # already done if you cloned as-is
cp apps/web/.env.example apps/web/.env
cp apps/landing/.env.example apps/landing/.env
pnpm dev          # backend :4000 + web :5173 + landing :4321 (Turborepo)
```

Open http://localhost:5173 (app) or http://localhost:4321 (landing page).

Other scripts: `pnpm test` (shared unit tests), `pnpm typecheck`, `pnpm lint`, `pnpm build`.

### Environment variables

| App | Var | Default | Purpose |
|---|---|---|---|
| backend | `PORT` | `4000` | HTTP port |
| backend | `CORS_ORIGINS` | `http://localhost:5173,http://localhost:8081` | Comma-separated allowed origins (web, Expo). `*` allows all |
| backend | `PUBLIC_BASE_URL` | `http://localhost:$PORT` | Used to build absolute media URLs in API responses |
| backend | `FFMPEG_PATH` | `ffmpeg` | ffmpeg binary for MP4 conversion |
| backend | `MAX_UPLOAD_MB` | `300` | Upload limit for `/recordings/convert` |
| backend | `STORAGE_DIR` / `SEED_FILE` | `storage/`, `data/scenes.json` | Override media / seed locations |
| web | `VITE_API_URL` | `http://localhost:4000` | Backend URL |
| landing | `PUBLIC_APP_URL` | `http://localhost:5173` | Where the "Get started" / "Watch demo" buttons link |
| landing | `SITE_URL` | `http://localhost:4321` | Public landing URL for canonical, Open Graph and sitemap. **Set it in production** |

### ffmpeg (optional, recommended)

`POST /recordings/convert` turns the browser's WebM recording into MP4 (H.264/AAC, `-preset veryfast`), which TikTok and iOS prefer.

```bash
sudo apt install ffmpeg      # Debian/Ubuntu
brew install ffmpeg          # macOS
```

Without it the endpoint returns `503 FFMPEG_UNAVAILABLE`, and the web app automatically falls back to **ffmpeg.wasm** in the browser. That's slower, and the first use downloads ~30 MB from jsDelivr. Safari records MP4 natively, so it needs no conversion at all.

## Adding a scene

1. Create `apps/backend/storage/scenes/<slug>/` and drop in:
   - `video.mp4`: H.264/AAC is the most compatible
   - `subtitles.vtt`: WebVTT (SRT is also parsed)
   - `poster.jpg` (or `.svg`/`.png`)
2. Add an entry to `apps/backend/data/scenes.json` (it's validated on load and re-read when the file changes):

```json
{
  "id": "scn_my_scene",
  "slug": "my-scene",
  "title": "My Scene",
  "character": "Someone",
  "show": "Some Show",
  "difficulty": "beginner",
  "durationSec": 45,
  "video": "video.mp4",
  "poster": "poster.jpg",
  "subtitles": "subtitles.vtt",
  "tags": ["monologue"]
}
```

`video`/`poster`/`subtitles` are file names relative to the scene folder, or absolute `https://` URLs (e.g. a CDN).

**The Ragnar scene** ("Who wants to be king?") plays straight from YouTube (`"video": "https://www.youtube.com/watch?v=pGm72WAsFfE"`) through the official YouTube embedded player, so it works with no download. Its `subtitles.vtt` in `apps/backend/storage/scenes/who-wants-to-be-king/` is built from the clip's transcript.

`video` can be any YouTube URL. Our own controls, speed, looping and synced subtitles all work over it. **Limitation:** browsers don't let a page capture a YouTube player's picture or sound, so duet recordings of a YouTube scene contain the poster plus your camera and voice. For a full duet export, put the clip in the scene folder as `video.mp4` and set `"video": "video.mp4"`.

### Word-level timing

Add WebVTT inline timestamps for exact karaoke timing:

```
00:00:01.000 --> 00:00:04.200
<v Ragnar>This <00:00:01.450>is <00:00:01.750>a <00:00:01.900>line.
```

Lines without them get estimated word timings: the line's duration is spread across its words, weighted by letter count.

## API

| Method | Path | |
|---|---|---|
| GET | `/scenes` | List scenes |
| GET | `/scenes/:slug` | One scene (404 `SCENE_NOT_FOUND`) |
| GET | `/media/scenes/<slug>/<file>` | Static media with HTTP Range (206) so seeking works; CORS-enabled so canvas/Web Audio can use it |
| GET | `/recordings/capabilities` | `{ convert: boolean, maxUploadMb }` |
| POST | `/recordings/convert` | multipart `file` (WebM) → MP4 download |
| GET | `/health` | |

Scenes sit behind a `SceneRepository` interface (`apps/backend/src/modules/scenes/scene.repository.ts`). The JSON implementation can be swapped for Prisma/Postgres in `app.ts` without touching routes or services.

## Web app

- **Player:** custom overlay controls, a scrubber with line tick marks, and 0.5× / 0.75× / 1× speed. `video.currentTime` is read on every `requestAnimationFrame` into a tiny external store. Only the components whose selected value changes re-render: the line list re-renders about once per line, the karaoke line every frame.
- **Script panel:** the current line is large with word-by-word fill, past lines are dimmed, and upcoming lines are muted. It auto-scrolls, pauses auto-scroll for 3 s after you scroll manually, and clicking a line seeks to it.
- **Loop line:** repeats 2/3/5/∞ times, with an optional pause after each repeat: Off, 1 s, 2 s, or Auto (as long as the line itself). During the pause a "Your turn" prompt appears.
- **Shortcuts:** `Space` play/pause · `←/→` previous/next line (← restarts the current line if you're more than 1 s into it) · `L` loop · `R` record.
- **Duet studio:** camera + mic (mirrored preview). Split 9:16 or picture-in-picture layout, composited on a 1080×1920 canvas at 30 fps with the karaoke subtitle burned in. Scene audio and mic are mixed with Web Audio. 3-2-1 countdown, start from the beginning or the selected line, auto-stop at the scene's end. Then preview, retake, or download WebM / MP4.
- **Graceful failures:** unsupported browsers get a list of what's missing. Denied permission, a busy camera, or a missing device each get a clear message. With no camera it records audio only (and vice versa). Safari falls back to MP4 recording.

## Known limitations (MVP)

- Recording draws on `requestAnimationFrame`, so it freezes if you switch tabs mid-take.
- Chrome's WebM recordings lack duration metadata, so they may not seek well in some players. The MP4 export fixes that.
- Wear headphones: echo cancellation doesn't reliably remove scene audio played through speakers.

## Landing page

`apps/landing` is a static Astro site: zero client JS except the small hero karaoke loop, self-hosted fonts, and `prefers-reduced-motion` support.

- `pnpm --filter @shadowspeak/landing build` outputs plain files in `apps/landing/dist/`. Deploy them to any static host (Netlify, Vercel, Cloudflare Pages, S3).
- Artwork lives in `public/images/`. Each image ships as `<name>.webp` (1672 px) plus `-960` and `-640` copies, so browsers download only the size they need. `src/components/Artwork.astro` renders them, and each placement sets its own focal point with `position`:
  - `shadowspeak-castle-background`: hero background, video card, phone
  - `shadowspeak-first-scene-cta-background`: the "Your first scene is waiting" banner

  To replace an image, overwrite its three files at the same 16:9 aspect ratio.
- `public/og.jpg` is the social-share image (1200×630). It's a screenshot of the hero, so regenerate it if the hero changes.
- `/privacy` and `/terms` are placeholders. Replace them before launch.
