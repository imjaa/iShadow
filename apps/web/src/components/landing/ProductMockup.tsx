import { useEffect, useId, useState } from "react";
import { Maximize, Play, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Artwork } from "./Artwork";

const WORDS = ["Who", "wants", "to", "be", "king?"];

/** Word-by-word karaoke loop: -1 = nothing spoken yet, WORDS.length = all spoken (hold). */
function useKaraokeLoop() {
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let i = -1;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      i = i >= WORDS.length ? -1 : i + 1;
      setActive(i);
      timer = setTimeout(step, i === WORDS.length ? 1600 : i === -1 ? 500 : 430);
    };
    step();
    return () => clearTimeout(timer);
  }, []);
  return active;
}

const ACTIVE = "text-ember-500 [text-shadow:0_0_18px_rgba(255,138,31,.55)] -translate-y-px";

export function ProductMockup() {
  const active = useKaraokeLoop();

  const wordClass = (i: number) => {
    // Static (reduced motion / before the loop starts): last word highlighted.
    if (active === null) return i === WORDS.length - 1 ? ACTIVE : "text-steel-50";
    if (i === active) return ACTIVE;
    return i < active ? "text-steel-50" : "text-steel-50/35";
  };

  return (
    <div className="relative mx-auto w-full max-w-[560px] pb-10 pr-14 sm:pr-24 lg:mx-0" aria-hidden="true">
      {/* player card */}
      <div className="glass-card overflow-hidden rounded-2xl border-white/[0.09] p-2.5">
        <div className="relative aspect-video overflow-hidden rounded-lg bg-black">
          <Artwork name="ishadow-castle-background" className="absolute inset-0 size-full" position="62% 45%" sizes="(min-width: 1024px) 520px, 90vw" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,.6))]" />
          <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-black/80 to-transparent px-3.5 pb-2.5 pt-8 text-steel-50">
            <Play className="size-4" fill="currentColor" strokeWidth={1.75} />
            <div className="relative h-[3px] flex-1 rounded-full bg-white/20">
              <div className="anim-scrub absolute inset-y-0 left-0 rounded-full bg-ember-500" style={{ width: "38%" }}>
                <span className="absolute -right-1.5 top-1/2 size-3 -translate-y-1/2 rounded-full bg-ember-500 shadow-[0_0_10px_rgba(255,138,31,.8)]" />
              </div>
            </div>
            <Volume2 className="size-4 text-steel-200" strokeWidth={1.75} />
            <Maximize className="size-4 text-steel-200" strokeWidth={1.75} />
          </div>
        </div>

        {/* subtitle panel */}
        <div className="mt-2.5 rounded-lg border border-white/[0.06] bg-black/30 py-3 pl-4 pr-14 sm:pr-4">
          <p className="truncate text-[13px] text-steel-500">What kind of king abandons his people?</p>
          <p className="my-1 text-[19px] font-semibold leading-snug sm:text-2xl">
            {WORDS.map((w, i) => (
              <span key={i}>
                <span className={cn("inline-block transition-[color,text-shadow,transform] duration-200", wordClass(i))}>{w}</span>
                {i < WORDS.length - 1 ? " " : ""}
              </span>
            ))}
          </p>
          <p className="truncate text-[13px] text-steel-500/70">Oh, you know how this works.</p>
        </div>
      </div>

      {/* phone: duet */}
      <div className="absolute bottom-0 right-0 w-[31%] max-w-[170px] rotate-[7deg]">
        <DuetPhone />
      </div>
    </div>
  );
}

/**
 * The duet phone: scene on top, the learner (glowing silhouette + voice waveform)
 * below, REC badge. Shared by the hero mockup and the How it works walkthrough.
 * Fills its container's width; size and tilt it from the outside.
 */
export function DuetPhone() {
  const rimId = useId(); // unique per copy: two phones can be on the page at once
  return (
    <div className="rounded-[26px] border border-steel-600/60 bg-gradient-to-b from-steel-700 to-steel-900 p-[5px] shadow-[0_30px_60px_-15px_rgba(0,0,0,.9)]">
      <div className="relative aspect-[9/19] overflow-hidden rounded-[21px] bg-black">
        <div className="absolute left-1/2 top-1.5 z-20 h-3.5 w-14 -translate-x-1/2 rounded-full bg-black" />
        {/* top: scene */}
        <div className="absolute inset-x-0 top-0 h-1/2 overflow-hidden">
          <Artwork name="ishadow-castle-background" className="absolute inset-0 size-full" position="53% 45%" sizes="170px" />
        </div>
        {/* bottom: the user */}
        <div className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-[radial-gradient(ellipse_at_70%_20%,#6b4a2c_0%,#2a1d13_45%,#0d0907_100%)]">
          <svg viewBox="0 0 100 100" className="absolute inset-x-0 bottom-0 h-[88%] w-full" preserveAspectRatio="xMidYMax meet">
            <defs>
              <linearGradient id={rimId} x1="1" y1="0" x2="0" y2="0">
                <stop offset="0" stopColor="#ffa84a" stopOpacity=".9" />
                <stop offset=".35" stopColor="#ffa84a" stopOpacity="0" />
              </linearGradient>
            </defs>
            <g fill="#120d09" stroke={`url(#${rimId})`} strokeWidth="1.6">
              <ellipse cx="50" cy="40" rx="17" ry="20" />
              <path d="M14 100 C16 76 30 66 50 66 C70 66 84 76 86 100Z" />
            </g>
          </svg>
          <div className="absolute bottom-2.5 left-1/2 flex h-4 -translate-x-1/2 items-end gap-[3px]">
            {[0.1, 0.35, 0.2, 0.5, 0.15, 0.4, 0.25].map((d, i) => (
              <span key={i} className="anim-wave w-[3px] rounded-full bg-ember-400" style={{ height: "100%", animationDelay: `-${d}s` }} />
            ))}
          </div>
        </div>
        <div className="absolute inset-x-0 top-1/2 z-10 h-px bg-gradient-to-r from-transparent via-ember-500/80 to-transparent" />
        <div className="absolute right-2 top-6 z-20 flex items-center gap-1 rounded-full bg-black/55 px-1.5 py-0.5 font-display text-[11px] tracking-wider text-steel-50">
          <span className="anim-rec size-1.5 rounded-full bg-blood" />
          REC
        </div>
      </div>
    </div>
  );
}
