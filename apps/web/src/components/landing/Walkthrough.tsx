import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Columns2, Mic, Repeat } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Artwork } from "./Artwork";

/** Sample line for the illustrations (original copy, not from any scene). */
const WORDS = ["Every", "word", "lights", "up", "as", "you", "speak."];

const STEPS = [
  {
    id: "listen",
    n: 1,
    title: "Listen & Absorb",
    body: "Hear native intonation and watch words light up in sync with the actor’s natural cadence.",
    Icon: Mic,
  },
  {
    id: "loop",
    n: 2,
    title: "Loop & Echo",
    body: "Isolate challenging lines. Slow the tempo down and speak during the “Your turn” pause until it feels effortless.",
    Icon: Repeat,
  },
  {
    id: "duet",
    n: 3,
    title: "Duet & Share",
    body: "Record your performance next to the scene with subtitles burned in. Download the MP4 to track your progress or share it online.",
    Icon: Columns2,
  },
] as const;

type StepId = (typeof STEPS)[number]["id"];
const AUTO_ADVANCE_MS = 6000;

/** Karaoke line: a highlight sweeps word by word. */
function ListenVisual() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(reduce ? 3 : 0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((x) => (x + 1) % (WORDS.length + 2)), 420);
    return () => clearInterval(t);
  }, [reduce]);
  return (
    <div className="flex h-full flex-col justify-center gap-6 px-6 sm:px-10">
      <p className="text-steel-400 sm:text-lg">Listen first, then read along.</p>
      <p className="text-2xl font-semibold leading-snug sm:text-[2rem]">
        {WORDS.map((w, k) => (
          <span
            key={k}
            className={cn(
              "transition-[color,text-shadow] duration-fast",
              k < i ? "text-steel-50" : k === i ? "text-ember-500 [text-shadow:0_0_24px_theme(colors.ember.500/50%)]" : "text-steel-50/40",
            )}
          >
            {w}{" "}
          </span>
        ))}
      </p>
      <p className="text-steel-400 sm:text-lg">Say it with the character, in sync.</p>
    </div>
  );
}

/** Loop counter + "Your turn" cue. */
function LoopVisual() {
  const reduce = useReducedMotion();
  const [rep, setRep] = useState(2);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setRep((r) => (r % 3) + 1), 1800);
    return () => clearInterval(t);
  }, [reduce]);
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 px-6">
      <div className="w-full max-w-sm rounded-lg border-l-[3px] border-frost bg-frost/[0.08] px-4 py-3 text-lg font-medium text-steel-50">
        Every word lights up as you speak.
      </div>
      <div className="flex items-center gap-3">
        <span className="inline-flex h-10 items-center gap-2 rounded-md bg-ember-500 px-3.5 text-sm font-medium text-void shadow-ember">
          <Repeat className="size-4" aria-hidden /> Looping
        </span>
        <span className="inline-flex h-10 items-center gap-1.5 rounded-md border border-ember-500/25 bg-ember-500/10 px-3 text-sm text-ember-300">
          Repeat <span className="font-mono font-semibold tabular-nums text-ember-400">{rep} / 3</span>
        </span>
      </div>
      <div className="flex items-center gap-2 text-frost">
        <span className="relative grid size-9 place-items-center rounded-full bg-frost/15 ring-1 ring-frost/50">
          <Mic className="size-4" aria-hidden />
          <span className="absolute inset-0 animate-ping rounded-full ring-2 ring-frost/40 motion-reduce:animate-none" />
        </span>
        <span className="font-display text-2xl tracking-display text-steel-50">Your turn</span>
      </div>
    </div>
  );
}

/** 9:16 split duet with a REC badge and burned-in subtitle. */
function DuetVisual() {
  return (
    <div className="flex h-full items-center justify-center gap-6 px-6">
      <div className="relative aspect-[9/16] h-[85%] max-h-80 overflow-hidden rounded-xl border border-white/10 bg-night shadow-glass-lg">
        <div className="h-1/2 bg-gradient-to-br from-steel-700 to-steel-900" />
        <div className="h-1/2 bg-gradient-to-br from-ember-700/60 to-night" />
        <div className="absolute inset-x-0 top-1/2 h-px bg-white/10" />
        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-crimson px-2 py-0.5 font-mono text-xs font-semibold text-steel-50">
          <span className="anim-rec size-1.5 rounded-full bg-steel-50" /> REC
        </span>
        <p className="absolute inset-x-3 top-[42%] text-center text-xs font-semibold text-steel-50 [text-shadow:0_1px_4px_theme(colors.void)]">
          Every word <span className="text-ember-400">lights</span> up
        </p>
      </div>
      <div className="hidden flex-col gap-2 sm:flex">
        {["MP4 · 4.2 MB", "WEBM · 6.8 MB"].map((f, k) => (
          <span
            key={f}
            className={cn(
              "inline-flex h-10 items-center rounded-md px-4 text-sm font-medium",
              k === 0 ? "bg-ember-500 text-void shadow-ember" : "border border-rune text-steel-200",
            )}
          >
            {f}
          </span>
        ))}
      </div>
    </div>
  );
}

const VISUAL: Record<StepId, () => React.JSX.Element> = { listen: ListenVisual, loop: LoopVisual, duet: DuetVisual };

/**
 * "How it works" as a 3-step walkthrough: a tab list on the left, a live
 * illustration on the right. Auto-advances until the visitor picks a step;
 * never auto-advances under reduced motion.
 */
export function Walkthrough() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<StepId>("listen");
  const [pinned, setPinned] = useState(false);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const index = STEPS.findIndex((s) => s.id === active);

  useEffect(() => {
    if (pinned || reduce) return;
    const t = setTimeout(() => setActive(STEPS[(index + 1) % STEPS.length]!.id), AUTO_ADVANCE_MS);
    return () => clearTimeout(t);
  }, [index, pinned, reduce]);

  const pick = (i: number) => {
    setPinned(true);
    setActive(STEPS[i]!.id);
    tabs.current[i]?.focus();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const delta = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    pick((index + delta + STEPS.length) % STEPS.length);
  };
  const Visual = VISUAL[active];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
      <div role="tablist" aria-label="How it works" aria-orientation="vertical" onKeyDown={onKeyDown} className="flex flex-col gap-3">
        {STEPS.map((s, i) => {
          const on = s.id === active;
          return (
            <button
              key={s.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              role="tab"
              id={`step-tab-${s.id}`}
              aria-selected={on}
              aria-controls="step-panel"
              tabIndex={on ? 0 : -1}
              onClick={() => pick(i)}
              className={cn(
                "glass-card relative overflow-hidden p-5 text-left transition-[border-color,background-color] duration-base sm:p-6",
                on ? "border-ember-500/40" : "opacity-80 hover:border-white/15 hover:opacity-100",
              )}
            >
              <div className="flex items-center gap-3.5">
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-full text-lg font-bold transition-colors duration-base",
                    on ? "bg-ember-500 text-void" : "bg-white/[0.06] text-steel-300",
                  )}
                >
                  {s.n}
                </span>
                <h3 className="text-xl font-semibold text-steel-50">{s.title}</h3>
                <s.Icon className={cn("ml-auto size-6 shrink-0 transition-colors", on ? "text-ember-400" : "text-steel-400")} strokeWidth={1.6} aria-hidden />
              </div>
              <p className="mt-3 leading-relaxed text-steel-300">{s.body}</p>
              {/* Auto-advance progress */}
              {on && !pinned && !reduce && (
                <motion.span
                  key={`${s.id}-progress`}
                  aria-hidden
                  className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-ember-500/70"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: AUTO_ADVANCE_MS / 1000, ease: "linear" }}
                />
              )}
            </button>
          );
        })}
      </div>

      <div
        id="step-panel"
        role="tabpanel"
        aria-labelledby={`step-tab-${active}`}
        className="glass-card relative min-h-[22rem] overflow-hidden sm:min-h-[26rem]"
      >
        {/* Castle backdrop, darkened toward the text (left/bottom) so copy stays readable. */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <Artwork name="ishadow-castle-background" className="absolute inset-0 size-full" position="60% 30%" sizes="(min-width: 1024px) 760px, 100vw" />
          {/* Phones: even veil (the card is too narrow for a side fade). Wider: fade toward the text on the left. */}
          <div className="absolute inset-0 bg-void/55 lg:bg-transparent lg:bg-gradient-to-r lg:from-void/95 lg:via-void/75 lg:to-void/35" />
          <div className="absolute inset-0 bg-gradient-to-t from-void/80 via-transparent to-void/40" />
        </div>
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-ember-500/10 blur-[90px]" />
        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] } }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.22 } }}
            className="absolute inset-0"
          >
            <Visual />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
