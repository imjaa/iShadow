import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";
import { Artwork } from "@/components/landing/Artwork";

// ───────────────────────────── platform glyphs ─────────────────────────────
// Simplified marks, only to show where duets will be shareable.

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden focusable="false">
      {/* cyan and red offsets behind the white note give the familiar glitch look */}
      <path transform="translate(-0.9 -0.6)" fill="#25F4EE" d={TIKTOK} />
      <path transform="translate(0.9 0.6)" fill="#FE2C55" d={TIKTOK} />
      <path fill="#fff" d={TIKTOK} />
    </svg>
  );
}
const TIKTOK =
  "M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z";

function ReelsIcon({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#FEDA75" />
          <stop offset="0.35" stopColor="#FA7E1E" />
          <stop offset="0.65" stopColor="#D62976" />
          <stop offset="1" stopColor="#962FBF" />
        </linearGradient>
      </defs>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="none" stroke={`url(#${id})`} strokeWidth="2" />
      <path d="M2.5 8h19M8.5 2.5 11.5 8M14.5 2.5 17.5 8" fill="none" stroke={`url(#${id})`} strokeWidth="1.8" />
      <path d="M10.2 11.2v5.6l4.8-2.8Z" fill={`url(#${id})`} />
    </svg>
  );
}

function ShortsIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden focusable="false">
      <path
        fill="#FF0033"
        d="M17.8 9.6 16 8.65l1.45-.77A3.74 3.74 0 0 0 14 1.3L6.2 5.42a3.74 3.74 0 0 0 0 6.6l1.8.94-1.45.77A3.74 3.74 0 0 0 10 20.3l7.8-4.12a3.74 3.74 0 0 0 0-6.58Z"
      />
      <path fill="#fff" d="M10 8.5v6l5-3Z" />
    </svg>
  );
}

const PLATFORMS = [
  // `pos`: around the page panel; `compactPos`: around the modal panel.
  { name: "TikTok", Icon: TikTokIcon, pos: "lg:left-[8%] lg:top-2 lg:-rotate-6", compactPos: "lg:left-[8%] lg:top-2 lg:-rotate-6", delay: 0 },
  { name: "Instagram Reels", Icon: ReelsIcon, pos: "lg:right-[6%] lg:top-6 lg:rotate-[5deg]", compactPos: "lg:right-[6%] lg:top-6 lg:rotate-[5deg]", delay: 0.8 },
  { name: "YouTube Shorts", Icon: ShortsIcon, pos: "lg:bottom-1 lg:left-[16%] lg:rotate-[3deg]", compactPos: "lg:bottom-1 lg:left-[16%] lg:rotate-[3deg]", delay: 1.6 },
] as const;

/** Export destination: a small glass capsule orbiting the core (floats on large screens). */
function PlatformChip({ name, Icon, className, delay }: (typeof PLATFORMS)[number] & { className?: string }) {
  const reduce = useReducedMotion();
  // The li places and tilts the chip (large screens only); the inner element floats,
  // so framer's transform doesn't override the tilt.
  return (
    <li className={cn("lg:absolute lg:z-20", className)}>
      <motion.span
        className="group flex items-center gap-2 rounded-full border border-white/[0.08] bg-night/70 py-1.5 pl-1.5 pr-3.5 text-xs backdrop-blur-xl transition-[border-color,box-shadow] duration-base hover:border-ember-500/35 hover:shadow-[0_0_24px_-6px_theme(colors.ember.500/45%)] lg:text-sm"
        animate={reduce ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay }}
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-void/80 ring-1 ring-white/[0.08] lg:size-8">
          <Icon className="size-4 lg:size-[18px]" />
        </span>
        <span className="font-medium text-steel-100">{name}</span>
        <span className="hidden font-mono text-[9px] uppercase tracking-[0.18em] text-steel-500 lg:inline">Export</span>
      </motion.span>
    </li>
  );
}

/** Module status light: reads like a system readout, not a marketing badge. */
function ModuleStatus() {
  return (
    <div className="inline-flex items-center gap-2.5 whitespace-nowrap rounded-md border border-white/[0.07] bg-void/60 py-1.5 pl-2.5 pr-3 font-mono text-[9.5px] uppercase tracking-[0.14em] sm:gap-3 sm:text-[10.5px] sm:tracking-[0.2em]">
      <span className="relative flex size-2" aria-hidden>
        <span className="absolute inline-flex size-full rounded-full bg-ember-500/70 motion-safe:animate-ping" />
        <span className="relative inline-flex size-2 rounded-full bg-ember-500 shadow-[0_0_8px_theme(colors.ember.500)]" />
      </span>
      <span className="text-steel-300">Recording module</span>
      <span className="h-3 w-px bg-white/10" aria-hidden />
      <span className="text-ember-400">In development</span>
    </div>
  );
}

/** Idle waveform: bars breathing gently, like an input waiting for a signal. */
function Waveform({ bars = 44, className }: { bars?: number; className?: string }) {
  return (
    <div className={cn("soon-wave flex h-10 items-center gap-[3px]", className)} aria-hidden>
      {Array.from({ length: bars }, (_, i) => {
        // Deterministic envelope: taller in the middle, with a little texture.
        const x = i / (bars - 1);
        const env = Math.sin(Math.PI * x);
        const h = 0.18 + 0.72 * env * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.7)));
        return (
          <span
            key={i}
            className={cn("w-[3px] flex-1 rounded-full", env > 0.55 ? "bg-ember-500/80" : "bg-steel-500/40")}
            style={{ height: `${Math.round(h * 100)}%`, animationDelay: `${(i % 11) * -0.23}s` }}
          />
        );
      })}
    </div>
  );
}

/**
 * Abstract preview of the duet layout: the scene on top, your camera below, an ember
 * divider, a karaoke subtitle strip and a REC light. Shapes and gradients only, plus
 * one existing artwork for the scene.
 */
function DuetPreview() {
  return (
    <div className="relative mx-auto w-[184px] shrink-0" aria-hidden>
      <div className="relative aspect-[9/16] overflow-hidden rounded-[22px] border border-white/[0.1] bg-void shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]">
        {/* scene */}
        <div className="absolute inset-x-0 top-0 h-1/2 overflow-hidden">
          <Artwork name="ishadow-castle-background" sizes="200px" className="size-full opacity-70 saturate-[0.8]" position="55% 40%" />
          <div className="absolute inset-0 bg-gradient-to-b from-void/40 via-transparent to-void/60" />
          <span className="absolute left-2.5 top-2.5 rounded bg-void/60 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.18em] text-steel-300 backdrop-blur">Scene</span>
        </div>
        {/* divider */}
        <div className="absolute inset-x-0 top-1/2 z-10 h-px bg-ember-500 shadow-[0_0_10px_theme(colors.ember.500)]" />
        {/* you */}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(ellipse_at_50%_35%,theme(colors.slate)_0%,theme(colors.night)_70%)]">
          <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(theme(colors.white/4%)_1px,transparent_1px),linear-gradient(90deg,theme(colors.white/4%)_1px,transparent_1px)] [background-size:16px_16px]" />
          {/* silhouette: head + shoulders */}
          <div className="absolute bottom-0 left-1/2 h-[46%] w-[70%] -translate-x-1/2 rounded-t-[999px] bg-gradient-to-b from-steel-700 to-steel-800" />
          <div className="absolute bottom-[38%] left-1/2 size-[30%] -translate-x-1/2 rounded-full bg-gradient-to-b from-steel-600 to-steel-700" style={{ aspectRatio: "1" }} />
          <span className="absolute left-2.5 top-2.5 rounded bg-void/60 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.18em] text-steel-300 backdrop-blur">You</span>
          {/* subtitle strip */}
          <div className="absolute inset-x-3 bottom-3 rounded-md bg-void/75 px-2 py-1.5 text-center text-[9px] font-semibold leading-tight text-steel-200 backdrop-blur">
            Say it like <span className="text-ember-400">you</span> mean it
          </div>
        </div>
        {/* REC */}
        <span className="absolute right-2.5 top-2.5 z-10 flex items-center gap-1 rounded bg-void/60 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.18em] text-steel-200 backdrop-blur">
          <span className="size-1.5 rounded-full bg-blood motion-safe:animate-pulse" /> Rec
        </span>
      </div>
      <p className="mt-2 text-center font-mono text-[9px] uppercase tracking-[0.22em] text-steel-600">Layout preview</p>
    </div>
  );
}

/** Thin L-shaped corner accents. */
function Corners() {
  const c = "pointer-events-none absolute size-4 border-ember-500/60";
  return (
    <>
      <span aria-hidden className={cn(c, "left-3 top-3 border-l border-t")} />
      <span aria-hidden className={cn(c, "right-3 top-3 border-r border-t")} />
      <span aria-hidden className={cn(c, "bottom-3 left-3 border-b border-l")} />
      <span aria-hidden className={cn(c, "bottom-3 right-3 border-b border-r")} />
    </>
  );
}

/** The recording core panel: status, headline, copy, CTA, idle waveform and the duet preview. */
function SoonCard({ titleId, children, compact, onClose }: { titleId: string; children?: ReactNode; compact?: boolean; onClose?: () => void }) {
  return (
    <div
      data-soon-panel
      className={cn(
        "relative z-10 mx-auto w-full overflow-hidden rounded-3xl border border-ember-500/25 bg-gradient-to-b from-iron/90 via-night/95 to-void/95 shadow-[0_0_0_1px_theme(colors.ember.500/6%),0_40px_120px_-40px_theme(colors.ember.500/35%)] backdrop-blur-xl",
        compact ? "max-w-2xl" : "max-w-3xl",
      )}
    >
      <Corners />
      {/* top scan line */}
      <div aria-hidden className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-ember-400/70 to-transparent" />
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-20 grid size-9 place-items-center rounded-full text-steel-400 transition-colors hover:bg-white/[0.08] hover:text-steel-50"
        >
          <X className="size-5" aria-hidden />
        </button>
      )}

      <div className={cn("relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]", compact ? "p-6 sm:p-8" : "p-7 sm:p-10")}>
        <div className="text-center md:text-left">
          <ModuleStatus />
          <h2 id={titleId} className="mt-5 font-display text-[2.6rem] uppercase leading-[0.92] tracking-display text-steel-50 sm:text-5xl lg:text-[3.5rem]">
            Duet recording is <span className="text-ember-500">almost here</span>
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-steel-300 md:mx-0">
            Record yourself side by side with the scene, subtitles burned in, then share your take straight to TikTok, Instagram Reels and YouTube Shorts.
          </p>
          {children && <div className="mt-7 flex flex-wrap justify-center gap-3 md:justify-start">{children}</div>}
        </div>
        <div className="hidden sm:block">
          <DuetPreview />
        </div>
      </div>

      {/* input meter */}
      <div className="relative flex items-center gap-4 border-t border-white/[0.06] bg-void/40 px-6 py-3 sm:px-10">
        <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.2em] text-steel-500">
          Input <span className="text-steel-600">·</span> Standby
        </span>
        <Waveform className="min-w-0 flex-1" bars={compact ? 36 : 56} />
        <span className="hidden shrink-0 font-mono text-[10px] tabular-nums tracking-[0.2em] text-steel-600 sm:inline">00:00:00</span>
      </div>
    </div>
  );
}

/**
 * Coming-soon "recording core" for duet recording: the module panel over a slowly
 * turning energy ring, with the export platforms orbiting it. On large screens the
 * capsules float around the panel; on smaller ones they sit in a row under it.
 */
export function RecordingComingSoon({
  children,
  compact = false,
  titleId,
  onClose,
}: {
  children?: ReactNode;
  /** Tighter panel (modal). */
  compact?: boolean;
  titleId?: string;
  /** Adds a close button to the panel (modal). */
  onClose?: () => void;
}) {
  const fallbackId = useId();
  const id = titleId ?? fallbackId;
  return (
    <div className={cn("relative mx-auto max-w-5xl", compact ? "lg:px-10 lg:py-16" : "lg:px-16 lg:py-16")}>
      {/* ambient glow + slowly turning energy ring behind the panel */}
      {/* Not clipped, so the ring's top and bottom arcs show in full above and below the
          panel. Its width never exceeds the container (no sideways scroll). The modal skips it. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
        <div className="absolute size-[30rem] max-w-full rounded-full bg-ember-500/[0.08] blur-3xl" />
        <svg
          viewBox="0 0 400 400"
          className={cn("soon-ring absolute aspect-square w-[min(35rem,calc((100%-2rem)*0.65))] max-w-none", compact ? "hidden" : "hidden lg:block")}
        >
          <circle cx="200" cy="200" r="198" fill="none" stroke="rgba(255,255,255,0.05)" />
          <circle cx="200" cy="200" r="180" fill="none" stroke="rgba(255,138,31,0.22)" strokeDasharray="2 10" />
          <circle cx="200" cy="200" r="160" fill="none" stroke="rgba(255,138,31,0.35)" strokeWidth="1.2" strokeDasharray="120 880" strokeLinecap="round" />
        </svg>
      </div>
      <SoonCard titleId={id} compact={compact} onClose={onClose}>
        {children}
      </SoonCard>
      <ul aria-label="Export destinations" className="relative mt-5 flex flex-wrap justify-center gap-2.5 lg:static lg:mt-0">
        {PLATFORMS.map((p) => (
          <PlatformChip key={p.name} {...p} className={compact ? p.compactPos : p.pos} />
        ))}
      </ul>
    </div>
  );
}

/** Modal version for the scene page's Record button. Escape or the backdrop closes it. */
export function RecordingComingSoonDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
      // Keep Tab inside the dialog.
      if (e.key === "Tab" && panel.current) {
        const items = [...panel.current.querySelectorAll<HTMLElement>("button, a[href]")];
        const first = items[0];
        const last = items[items.length - 1];
        if (!first || !last) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      previous?.focus();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-overlay grid place-items-center overflow-y-auto bg-void/75 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onMouseDown={(e) => {
            // Anything outside the card and the chips counts as the backdrop.
            if (!(e.target as HTMLElement).closest("[data-soon-panel], li")) onClose();
          }}
        >
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="relative w-full max-w-lg lg:max-w-4xl"
            initial={reduce ? false : { opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
          >
            <RecordingComingSoon compact titleId={titleId} onClose={onClose}>
              <button type="button" data-autofocus onClick={onClose} className="btn-primary h-11 px-6">
                Keep practicing
              </button>
            </RecordingComingSoon>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
