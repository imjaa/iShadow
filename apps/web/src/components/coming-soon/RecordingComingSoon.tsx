import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CircleDot, X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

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
  { name: "TikTok", Icon: TikTokIcon, pos: "lg:left-[2%] lg:top-[14%] lg:-rotate-6", delay: 0 },
  { name: "Instagram Reels", Icon: ReelsIcon, pos: "lg:right-[1%] lg:top-[36%] lg:rotate-[5deg]", delay: 0.6 },
  { name: "YouTube Shorts", Icon: ShortsIcon, pos: "lg:bottom-[10%] lg:left-[7%] lg:rotate-[4deg]", delay: 1.2 },
] as const;

function PlatformChip({ name, Icon, className, delay }: (typeof PLATFORMS)[number] & { className?: string }) {
  const reduce = useReducedMotion();
  // The li places and tilts the chip (large screens only); the inner element floats,
  // so framer's transform doesn't override the tilt.
  return (
    <li className={cn("lg:absolute", className)}>
      <motion.span
        className="glass flex items-center gap-2.5 rounded-2xl border-white/[0.09] px-3.5 py-2.5 text-sm shadow-glass"
        initial={{ opacity: 0, y: 8 }}
        animate={reduce ? { opacity: 1, y: 0 } : { opacity: 1, y: [0, -6, 0] }}
        transition={
          reduce
            ? { duration: 0.3 }
            : { opacity: { duration: 0.4, delay: delay * 0.3 }, y: { duration: 4.5, repeat: Infinity, ease: "easeInOut", delay } }
        }
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-void/70 ring-1 ring-white/[0.08]">
          <Icon className="size-5" />
        </span>
        <span className="font-medium text-steel-100">{name}</span>
      </motion.span>
    </li>
  );
}

/** The card itself: what duet recording will do, with a "coming soon" pill. */
function SoonCard({ titleId, children, compact, onClose }: { titleId: string; children?: ReactNode; compact?: boolean; onClose?: () => void }) {
  return (
    <div className={cn("glass-card relative z-10 mx-auto w-full max-w-md overflow-hidden rounded-3xl text-center", compact ? "p-6 sm:p-7" : "p-7 sm:p-9")}>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-20 grid size-9 place-items-center rounded-full text-steel-400 transition-colors hover:bg-white/[0.08] hover:text-steel-50"
        >
          <X className="size-5" aria-hidden />
        </button>
      )}
      <div aria-hidden className="pointer-events-none absolute -top-16 left-1/2 size-48 -translate-x-1/2 rounded-full bg-crimson/25 blur-3xl" />
      <div className="relative">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-crimson/15 text-crimson ring-1 ring-crimson/30">
          <CircleDot className="size-7" aria-hidden />
        </span>
        <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-ember-500/30 bg-ember-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-ember-400">
          <span className="size-1.5 rounded-full bg-ember-400 motion-safe:animate-pulse" aria-hidden />
          Coming soon
        </p>
        <h2 id={titleId} className="mt-4 text-2xl font-semibold tracking-tight text-steel-50">
          Duet recording is almost here
        </h2>
        <p className="mt-2 text-steel-300">
          Record yourself side by side with the scene, subtitles burned in, then share your take straight to TikTok, Instagram Reels and YouTube Shorts.
        </p>
        {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
      </div>
    </div>
  );
}

/**
 * Coming-soon card for duet recording, surrounded by the platforms duets will be
 * shareable to. On large screens the chips float around the card; on smaller ones
 * they sit in a row under it.
 */
export function RecordingComingSoon({
  children,
  compact = false,
  titleId,
  onClose,
}: {
  children?: ReactNode;
  /** Tighter card padding (modal). */
  compact?: boolean;
  titleId?: string;
  /** Adds a close button to the card (modal). */
  onClose?: () => void;
}) {
  const fallbackId = useId();
  const id = titleId ?? fallbackId;
  return (
    <div className="relative mx-auto max-w-4xl lg:px-8 lg:py-16">
      {/* soft stage rings behind the card */}
      <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden">
        <div className="size-[34rem] max-w-full rounded-full border border-white/[0.04]" />
        <div className="absolute size-[24rem] max-w-full rounded-full border border-white/[0.05]" />
      </div>
      <SoonCard titleId={id} compact={compact} onClose={onClose}>
        {children}
      </SoonCard>
      <ul aria-label="Share to" className="relative mt-6 flex flex-wrap justify-center gap-3 lg:static lg:mt-0">
        {PLATFORMS.map((p) => (
          <PlatformChip key={p.name} {...p} className={p.pos} />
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
            if (!(e.target as HTMLElement).closest(".glass-card, li")) onClose();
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
