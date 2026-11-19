# iShadow Design System: MASTER

> Global source of truth for every screen in `apps/web`. A file in `pages/<page>.md` overrides this one for that page only.
> Direction: **Cinematic Studio / Warm Ember Nocturne**: OLED-deep dark surfaces, one molten ember accent, cold steel chrome, broadcast typography.
> Code lives in `packages/ui-tokens` (values) → `ishadowPreset` (Tailwind) → `apps/web/tailwind.config.ts` (shadows, keyframes) → `apps/web/src/index.css` (component classes).

Generator basis: ui-ux-pro-max `--design-system` for "video streaming entertainment dark cinematic" → **Dark Mode (OLED)** style, **Hero-Centric** landing pattern, Inter body. Its palette (cinema black and play red) is replaced by our own ember palette. The first query ("language learning") returned a kids' Claymorphism system, which was rejected as off-brand.

---

## 1. Color

All colors come from tokens. **No raw hex or rgba in components.** The only exceptions are the canvas compositor and gradients that can't take a class; those import `colors` from `@ishadow/ui-tokens`.

### Surfaces (darkest → raised)
| Token | Hex | Use |
|---|---|---|
| `void` | `#050608` | Page background, video letterbox |
| `night` | `#0B0D10` | Panels, header glass base |
| `iron` | `#12151A` | Cards, raised surfaces, popovers |
| `slate` | `#1B1F26` | Inputs, hover fill, secondary buttons |
| `rune` | `#262B33` | Solid borders, dividers on opaque surfaces |
| glass border | `white/[0.06]` (hover `white/[0.10]`) | 1px ring on any translucent surface |

### Steel neutrals (text and chrome)
| Token | Hex | Contrast on `void` / `iron` | Allowed for |
|---|---|---|---|
| `steel-50` | `#F2F5F8` | 18.5 / 16.7 | Headings, active karaoke text, primary text on video |
| `steel-100` | `#E3E8EE` | n/a | Default body text (`foreground`) |
| `steel-200` | `#C7CFD8` | 12.9 / 11.6 | Secondary body text |
| `steel-300` | `#A3ADBA` | 8.9 / 8.1 | Muted text, inactive tabs, icons |
| `steel-400` | `#7D8896` | 5.6 / 5.1 | **Smallest allowed text color**: captions, hints, meta |
| `steel-500` | `#5E6875` | 3.6 / 3.2 | **Never for text.** Use for disabled icons, decorative rules, placeholder (with label present) |
| `steel-600…900` | | <2.4 | Borders, tracks, skeletons only |

### Accents and semantic colors
| Token | Hex | Role |
|---|---|---|
| `ember-500` | `#FF8A1F` | **The** accent: primary CTA, active word, active route, progress. 8.6:1 on void; text on ember is `void` (8.6:1) |
| `ember-400` | `#FFA84A` | Hover on primary, karaoke gradient start |
| `ember-300` / `600` / `700` | | Highlights / pressed / deep glow |
| `blood` | `#E5484D` | Live REC, destructive, errors (5.2:1 on void; use `blood` text only ≥14px semibold, or on `void`/`night`) |
| `frost` | `#7CC4FA` | Focus ring, info, "your turn" cue, loop markers (10.8:1) |
| `moss` | `#4CC38A` | Success, beginner, mic level "good" |

### Semantic roles (shadcn aliases in the preset)
`background=void`, `foreground=steel-100`, `muted=iron / steel-400`, `border=rune`, `ring=frost`, `primary=ember-500 / void`, `destructive=blood / steel-50`.

### Karaoke states (subtitle panel)
| State | Style | Contrast target |
|---|---|---|
| Active word | ember-400 → ember-500 sweep + `0 0 24px ember/45` glow | ≥ 7:1 (ember-500 on night = 8.3) |
| Past words (current line) | `steel-50` | ≥ 7:1 |
| Upcoming words (current line) | `steel-50/55` (was `/35` ≈ 3:1) | ≥ 4.5:1 |
| Inactive lines | `steel-300` | ≥ 4.5:1 |
| Loop-marked line | `frost` left rule + `frost/10` fill | n/a |

### Mic meter ramp
`moss` (< −18 dBFS) → `ember-400` (−18…−6) → `blood` (> −6, clipping). Silence for over 2 s shows a `steel-300` "No input detected" hint.

---

## 2. Typography

| Role | Font | Size / line | Notes |
|---|---|---|---|
| Display XL (hero) | Bebas Neue | `6xl` 88/84 → `4xl` on mobile | uppercase, `tracking-display` 0.02em, `leading-[0.92]` |
| Display (page title) | Bebas Neue | `4xl` 48/52 → `3xl` mobile | `.display` class |
| Section / card title | Bebas Neue | `2xl` 28/36 / `xl` 22/30 | |
| Eyebrow | Bebas Neue | `lg` 18 | `tracking-[0.08em] text-ember-500` |
| Body | Inter Variable | `base` 16/24 | `steel-100` |
| UI / secondary | Inter Variable | `sm` 14/20 | |
| Caption / meta | Inter Variable | `xs` 12/16 | **Minimum size. `text-[10px]` and `text-[11px]` are banned** |
| Badge label | Inter Variable | `xs` 12, semibold, uppercase, `tracking-wide` | |
| Karaoke active line | Inter Variable | `xl` 22/30 → `2xl` 28/36 on lg | semibold |
| Karaoke other lines | Inter Variable | `base` 16 → `lg` 18 | |
| Timecode / counters | JetBrains Mono | `xs`/`sm` | `tabular-nums` always |

Rule: use only scale steps. Arbitrary `text-[Npx]` is allowed only inside the landing artwork mockups, which are scaled illustrations.

---

## 3. Spacing, radii and layout

- **Spacing:** 4-pt grid from tokens. Panel padding is `p-4` on mobile and `p-5` on sm+; card gaps are `gap-4`/`gap-6`; page gutters are `px-4` (mobile), `sm:px-6`, `lg:px-8`.
- **Container:** `max-w-page` (1200px). The scene studio uses the full width.

### Radii: one role per step (no arbitrary radii)
| Token | px | Use |
|---|---|---|
| `rounded-sm` | 6 | Kbd chips, tiny tags, scrubber ticks |
| `rounded-md` | 10 | Buttons (sm/default), inputs, selects, segmented track |
| `rounded-lg` | 14 | Cards, menus, popovers, video frame, segmented pill (`md` minus 2 px inside the track) |
| `rounded-xl` | 20 | Panels, dialogs, the studio modal |
| `rounded-2xl` | 28 | Hero media, landing feature cards |
| `rounded-full` | | Pills: badges, avatars, landing CTAs (`.btn`), icon toggles, dots |

Audit found `rounded-[3px]`, `[5px]`, `[8px]` ×2, `[21px]` and `[26px]`. Each one maps to the nearest role above.

- **Breakpoints:** 375 (base), `sm` 640, `md` 768, `lg` 1024, `xl` 1280, plus a 1440 check. Design mobile-first.
- **Touch targets:** at least 40px on desktop and 44px on touch (`size="icon"` is 40; use `h-11` in mobile toolbars).
- **No layout shift:** video frames reserve `aspect-video`; docking the player animates `transform` and `opacity` only; skeletons match final dimensions.

---

## 4. Elevation, glass and borders

| Level | Recipe | Use |
|---|---|---|
| 0 Flat | `bg-void` | Page |
| 1 Panel | `bg-night` + `border border-white/[0.06]` | Script panel, settings |
| 2 Glass | `.glass` = `bg-night/55 backdrop-blur-xl border-white/[0.06] shadow-glass` | Header, overlays on video, toolbars |
| 3 Raised | `bg-iron` + `shadow-glass-lg` | Menus, popovers, dialogs |
| Glow | `shadow-ember` / `shadow-ember-lg` | Primary CTA and record button only |

**Focus:** a global `:focus-visible` gives `ring-2 ring-frost/70 ring-offset-2 ring-offset-void`. Components must never remove it. Inside video overlays, use `ring-offset-0`.

---

## 5. Motion

| Token | ms | Use |
|---|---|---|
| `fast` | 120 | Hover, press, color |
| `base` | 220 | Menus, segmented pill, tooltips |
| `slow` | 420 | Modals, page sections, overlay fades |

- **Easing:** `out` = `[0.16, 1, 0.3, 1]` (enter); `inOut` = `[0.65, 0, 0.35, 1]` (move). Exits run about 30% faster than enters.
- **Springs** for layout indicators: `{ stiffness: 500, damping: 38 }`.
- **Press:** `active:scale-[0.98]` on buttons and cards.
- **Reduced motion:** wrap the app in `<MotionConfig reducedMotion="user">`. CSS keyframes are disabled in the existing `prefers-reduced-motion` block, and every new keyframe class must be added there. Countdown, REC blink and "Your turn" pulse fall back to static states.
- Animate only `transform`, `opacity`, `filter` and `color`. Never animate `width`, `height` or `top`.

---

## 6. Component specs

### Button (`components/ui/button.tsx`)
- **Variants:**
  - `default` (ember)
  - `secondary` (slate)
  - `outline`
  - `ghost`
  - `glass`
  - `destructive` (blood)
  - **`record`** (blood, `shadow-[0_0_0_1px_blood/40,0_8px_32px_-8px_blood/60]`, round)
- **Sizes:** `sm` (h-8), `default` (h-10), `lg` (h-12), `icon` (40), `icon-sm` (32).
- **States:**
  - hover lightens one step
  - `active:scale-[0.98]`
  - `disabled:opacity-40`
  - `loading` prop shows a `Loader2` spin, keeps the width and sets `aria-busy`
- **Icon-only buttons require `aria-label`.** The audit found three in AdminScenesPage that use only `title`.

### Badge
- Pill (`rounded-full`), `text-xs` uppercase `tracking-wide` semibold (replaces `text-[11px]`).
- Difficulty badges get a 6px glowing status dot (`moss`, `ember-500` or `blood`) instead of the signal icon, or alongside it.
- Variants: `default`, `beginner`, `intermediate`, `advanced`, `live` (blood fill with a blinking dot).

### Segmented and Dropdown
- **Segmented:** `rounded-md` track, `rounded-[8px]` → `rounded-lg` pill with spring `layoutId` (already implemented). Keep `role="radiogroup"` and add arrow-key navigation.
- **Dropdown:** `bg-iron` raised level, scale-and-fade from 0.96 at `base` duration, `rounded-lg`, checkmark for the selected item.

### Native controls
`<select>` in `form.tsx` stays native for accessibility, but is styled with tokens (chevron background and `bg-slate`). There are no unstyled inputs.

### App shell (header)
- **One `AppHeader` component.** Today `UserMenu.tsx` and `ScenePage.tsx` each render their own header.
- Glass, `h-16`, `border-b border-white/[0.06]`, sticky.
- Content: logo, then a breadcrumb (`Scenes / <scene title>` on the studio), then route links with an ember underline indicator (`layoutId`), then a `?` shortcuts popover, then the user menu.

### Scene card
- 16:9 poster in a `rounded-lg` frame; image scales 1.05 on hover over 420ms `out`.
- Gradient scrim from bottom (`void/90 → transparent`); difficulty badge top-left, duration chip (mono) top-right.
- Character and show line sits on the scrim; a play glyph fades in on hover/focus.
- Skeleton is the same aspect with a `bg-iron` shimmer. Empty state is a Lucide icon, one line of text and a reset-filters button.

### Player and studio
- **Scrubber:** 4px track (`steel-700`), ember fill, cue ticks as `rounded-sm` 2px marks in `steel-500`, active loop range in `frost/30`. The thumb grows on hover and focus. It is keyboard-operable with `role="slider"`.
- **Rate control:** Segmented 0.75 / 0.9 / 1.0.
- **"Your turn" overlay:** glass chip with a `frost` pulsing ring (static under reduced motion).
- **Loop toggle:** `aria-pressed`, label "Loop line" with a mono counter `3 / ∞`.

### Subtitle panel
- The active line stays centered with `scrollIntoView({ block: "center", behavior })`. Behavior is `smooth` normally and `auto` under reduced motion. Auto-scroll pauses for 4 s after a manual scroll.
- Each line is a `<button>` (click to seek) with `aria-current="true"` on the active line. The panel has `aria-live="off"`, so the karaoke doesn't spam screen readers, and a polite live region announces only line changes when the player is paused.

### Recording studio
- Full-screen `void/95` backdrop with `.grain`, entering at `slow` duration.
- `LayoutPicker` uses small SVG diagrams for side-by-side, top/bottom and picture-in-picture, with a `rounded-lg` selected ring in ember.
- `MicMeter`: `role="meter"` with `aria-valuenow`, `aria-valuemin`, `aria-valuemax` and `aria-label="Microphone level"`, using the colour ramp from §1.
- `Countdown`: an SVG ring stroke animation and a large Bebas number, announced through `aria-live="assertive"`.
- **Preview:** retake is bound to `R` (shown as a `<kbd>`), and the download buttons show size and progress.

**Engine files are read-only for this overhaul:**
- `recording/compositor.ts`
- `recording/audio-mix.ts`
- `hooks/useTabCapture.ts`
- `lib/youtube.ts`
- `packages/shared/**`

---

## 7. Icons
Use Lucide only, with `strokeWidth` 2 (2.5 at 14px and below). Decorative icons get `aria-hidden`. Sizes are 16 (UI), 20 (toolbar) and 24 (hero/empty). The audit found no emoji in the code.

---

## 8. Anti-patterns (banned)
1. Unstyled native inputs or selects.
2. Arbitrary radii (`rounded-[Npx]`) or arbitrary text sizes (`text-[10px]`, `text-[11px]`) outside the landing mockups.
3. Raw hex or rgba in TSX (audit: 33 occurrences in 13 files). Use tokens or `colors.*`.
4. `steel-500` or darker as a text color (audit: 38 uses of `text-steel-500`, which is 3.6:1 and fails AA).
5. Layout shift when the player docks or undocks, or when media loads.
6. Emoji as UI icons.
7. Icon-only buttons without `aria-label`.
8. Removing focus rings, or hover-only affordances with no focus equivalent.
9. Animating layout properties, or motion with no reduced-motion path.
10. More than one ember-glow element competing in a single view (the glow marks the primary action).
11. A light theme. The product is dark-only (`color-scheme: dark`).

---

## 9. Phase 1 audit: findings to fix in Phases 2–4

| # | Finding | Where | Fix (phase) |
|---|---|---|---|
| A1 | `text-steel-500` used as text in 38 places (3.6:1, fails AA) | many | Bump to `steel-400` (P2/P4) |
| A2 | Future karaoke words at `steel-50/35` (~3:1) | `KaraokeWords.tsx` | `/55` (P3B) |
| A3 | `text-[10px]`/`text-[11px]` ×24 | badges, meta | `text-xs` (P2) |
| A4 | 6 arbitrary radii | segmented, landing, misc | Map to role scale (P2) |
| A5 | 33 raw colour literals in 13 files | landing, karaoke, player, Google button | Tokens; the Google logo colours are exempt as brand marks (P2/P3) |
| A6 | Two separate headers | `UserMenu.tsx`, `ScenePage.tsx` | Single `AppHeader` (P2) |
| A7 | No `MotionConfig reducedMotion` | app root | Add (P2) |
| A8 | Three icon buttons with only `title` | `AdminScenesPage.tsx` | `aria-label` (P2) |
| A9 | Button has no `loading` or `record` variant; press is `0.97` | `button.tsx` | Add; `0.98` (P2) |
| A10 | Two button systems (`.btn*` CSS for landing, cva Button for the app) | `index.css` | Keep `.btn` as the landing pill style, documented as such (P2) |
| A11 | Segmented has no arrow-key navigation | `segmented.tsx` | Add (P2) |

Spec corrections versus the brief:
- There is no `apps/landing`; it was merged into `apps/web` at `/`, so Phase 3D targets `components/landing/*`.
- The scene catalog is `pages/ScenesPage.tsx` (there is no `HomePage.tsx`).
- The app name is **iShadow**.
- The `frost` token is `#7CC4FA`, not `#38bdf8`. It is kept because it already passes 10.8:1 and is wired through the preset.
