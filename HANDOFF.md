# Handoff: Duet recording of YouTube scenes

Status as of 2026-11-17. The changes below are **uncommitted** (`git status` shows 9 modified + 2 new files under `apps/web`).

## Context (read first)

- Monorepo: pnpm + Turborepo. `pnpm dev` runs backend `:4000` and web `:5173` (the landing page is the web app's `/` route; scenes are at `/scenes`). See `README.md`.
- Scenes are defined in `apps/backend/data/scenes.json`. Both current scenes use **YouTube URLs** as `video`, so the web app plays them through the YouTube IFrame API (`apps/web/src/lib/youtube.ts`, `usePlayer.ts`).
- The **Duet Studio** (`apps/web/src/components/record/RecordStudio.tsx`) composites the scene + the user's webcam onto a 1080×1920 canvas (`recording/compositor.ts`), mixes audio with Web Audio (`recording/audio-mix.ts`), and records with MediaRecorder (`hooks/useDuetRecorder.ts`).
- **Core constraint:** a page cannot draw a cross-origin YouTube iframe onto a canvas or route its audio into Web Audio. With a local `video.mp4` scene, recording works fully (that path predates this work and is unchanged).

## The two bugs the user reported

1. While recording a YouTube scene, the scene in the recorded video doesn't move: a frozen thumbnail (Firefox), or a **black** picture (Chrome).
2. The recording has no sound: no scene audio, and **no user voice**.

## What was done (approach chosen by the user: tab capture, "Fix B")

When a YouTube scene is open in desktop Chrome/Edge:

1. The page's YouTube player frame is **docked**: pinned with `position: fixed` over a "Live scene" slot in the studio. It's repositioned, not re-parented, so the iframe doesn't reload. Files: `VideoPlayer.tsx` (`dock` prop, `DockRect`), `ScenePage.tsx` (`dock` state), `RecordStudio.tsx` (slot measurement → `onDockChange`).
2. On the first Record click, `getDisplayMedia({ preferCurrentTab: true, audio: … })` captures **this tab**, then `track.cropTo(CropTarget.fromElement(player.frameRef))` crops the capture to the player (Region Capture). File: `hooks/useTabCapture.ts`. The capture is reused for retakes and stopped when the studio closes.
3. The cropped capture plays in a detached `<video>` that the compositor uses as the scene source. The tab's audio track is mixed into the recording (`audio-mix.ts` → `sceneStream`). Files: `useDuetRecorder.ts`, `audio-mix.ts`.
4. Support check: `canCaptureTab()` in `lib/media-support.ts`. Note: `cropTo` lives on `BrowserCaptureMediaStreamTrack.prototype`, **not** `MediaStreamTrack.prototype`. An earlier version checked the wrong one and always returned false.
5. Fallbacks: other browsers (Firefox, Safari, mobile), or a cancelled share prompt, record the poster + camera + mic, with explanatory UI and a "record without the scene" option.
6. Auto-stop fix: YouTube is paused `END_GUARD_SEC` (0.35 s) before its end to avoid YouTube's end screen, so the recorder's "scene ended" check now allows 0.6 s of slack.

### Bug: black picture in Chrome (found from the user's test, now fixed)

The player's wrapper in `ScenePage.tsx` was `sticky top-0 z-10 … sm:static`. It's a **flex item**, and a flex item with a z-index creates a stacking context even when `position: static`. That trapped the docked frame (z-70) below the studio overlay (z-50). Chrome captured the studio's dark background, which gave black video while tab audio still worked.
Fix: the wrapper is `z-auto` when docked and `sm:z-auto` on desktop. After the fix, the docked frame is the top layer at its rect (`document.elementsFromPoint`), and a pipeline replica captures bright test content instead of near-black.

### Bug: missing voice (both browsers)

Tests with Chrome's fake microphone always record mic audio (RMS ≈ 0.095), so the mixing code works. The user's voice was missing in **both** Chrome and Firefox, which points to the browser using the wrong or silent input device (Linux, wired earphones with mic).
Added: a **mic picker** (remembered in localStorage, refreshed on `devicechange`) and a **live level meter** that warns when the selected mic stays silent. Files: `hooks/useUserMedia.ts` (`mics`, `micId`, `selectMic`), `components/record/MicMeter.tsx`, `RecordStudio.tsx`.

## Verified (headless Chrome 156 via puppeteer-core)

- Typecheck, lint and tests pass across the repo (`pnpm turbo run typecheck lint test` → 9/9).
- Capture API support detected: `canCaptureTab() === true`.
- Tab capture + `cropTo` on the player frame works. With `width/height: { ideal: 1920/1080 }` the capture matches the frame's pixel size (without it Chrome downscales, e.g. 800×450 for an 843×474 frame).
- The docked frame renders above the studio, and the cropped capture contains the frame's content.
- Mic picker lists devices, the meter responds to audio, and recordings contain mic audio.

## NOT verified (needs a real browser and a human)

- A full YouTube take end to end. YouTube doesn't play in headless Chrome, so the docked player, share prompt, scene audio and moving scene video were never observed together.
- Whether the user's real microphone works once the right device is selected.

## How to test

1. `pnpm dev`, open `http://localhost:5173/scene/trial-by-combat` in desktop Chrome, hard reload (Ctrl+Shift+R).
2. Click **Record** (top right) to open the Duet Studio. The **Live scene** panel should show the YouTube player.
3. Speak and watch the mic meter. If it's flat, pick another device in the **Mic** dropdown.
4. Press **Record**, choose **This tab**, keep **Also share tab audio** on, and record about 10 s with headphones.
5. Play back the take. Expected: Tyrion moving in the top half, the user below, and both voices audible.

## Known limitations / risks

- Capture quality is bounded by the Live-scene panel's on-screen size (`max-w-xl`, about 576 CSS px). It's soft on 1× displays.
- Chrome shows a share prompt the first time per studio session, plus a "sharing this tab" bar.
- Without headphones the mic also records the scene from the speakers.
- **Policy:** hiding YouTube's player UI (the iframe is cropped in `VideoPlayer.tsx`) and recording YouTube content conflict with YouTube's API terms. For a public launch, host clips as `video.mp4` (`"video": "video.mp4"` in `scenes.json`). That path needs no tab capture and works in every browser.
- Possible follow-up: add a limiter (DynamicsCompressor) in `audio-mix.ts`. Tests showed peaks around 1.0, so loud voices can clip.

## File map for this work

| File | Role |
|---|---|
| `apps/web/src/hooks/useTabCapture.ts` (new) | getDisplayMedia + Region Capture, capture lifecycle |
| `apps/web/src/components/record/MicMeter.tsx` (new) | live mic level + silence warning |
| `apps/web/src/components/record/RecordStudio.tsx` | Live-scene slot, capture flow, mic picker, guidance UI |
| `apps/web/src/hooks/useDuetRecorder.ts` | scene source = video / tab capture / poster; tab audio; auto-stop slack |
| `apps/web/src/recording/audio-mix.ts` | `sceneStream` (tab audio) input |
| `apps/web/src/components/player/VideoPlayer.tsx` | `dock` prop, `frameRef`, hides own overlays when docked |
| `apps/web/src/pages/ScenePage.tsx` | dock state; **stacking-context fix** on the player wrapper |
| `apps/web/src/hooks/usePlayer.ts` | `frameRef`, YouTube end guard |
| `apps/web/src/hooks/useUserMedia.ts` | mic list/selection, remembered device |
| `apps/web/src/lib/media-support.ts` | `canCaptureTab()` |
| `apps/web/src/lib/youtube.ts` | `END_GUARD_SEC`, restart-from-end on play |
