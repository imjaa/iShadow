import { animate, motion, useReducedMotion, useScroll, useTransform, type AnimationPlaybackControls } from "framer-motion";
import { type ReactNode, type RefObject, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const EASE = [0.65, 0, 0.35, 1] as const; // motion.easing.inOut
const DURATION = 1.1;
/** Wheel events closer together than this belong to the same gesture (trackpad inertia). */
const GESTURE_GAP_MS = 220;
/** After a glide lands, briefly ignore stray wheel events (end of inertia). */
const COOLDOWN_MS = 250;
const DESKTOP = "(min-width: 1024px)";

/**
 * Desktop paging for a scroll container of full-screen sections: one wheel notch,
 * trackpad swipe or PageUp/PageDown/↑/↓/Space/Home/End glides to the next section
 * with an eased animation. A section taller than the screen is first scrolled to
 * its end. Phones keep native scrolling; reduced motion turns paging off.
 */
export function useSectionPaging(containerRef: RefObject<HTMLElement | null>) {
  const reduce = useReducedMotion();

  useEffect(() => {
    const c = containerRef.current;
    if (!c || reduce) return;
    const mq = window.matchMedia(DESKTOP);
    let anim: AnimationPlaybackControls | null = null;
    let lastWheelAt = 0;
    let cooldownUntil = 0;

    const sections = () => [...c.querySelectorAll<HTMLElement>("[data-section]")];

    /** Next stop in a direction: the end of the current section if it overflows, else the neighbour. */
    const targetFor = (dir: 1 | -1) => {
      const top = c.scrollTop;
      const vh = c.clientHeight;
      const max = c.scrollHeight - vh;
      const list = sections();
      const i = Math.max(0, list.findLastIndex((s) => s.offsetTop <= top + 2));
      const cur = list[i]!;
      const curEnd = cur.offsetTop + cur.offsetHeight - vh; // scrollTop that shows the section's bottom
      if (dir === 1) {
        if (curEnd > top + 2) return Math.min(curEnd, top + vh);
        return Math.min(max, list[i + 1]?.offsetTop ?? max);
      }
      if (top > cur.offsetTop + 2) return Math.max(cur.offsetTop, top - vh);
      const prev = list[i - 1];
      return prev ? Math.max(prev.offsetTop, prev.offsetTop + prev.offsetHeight - vh) : 0;
    };

    const glideTo = (to: number) => {
      if (Math.abs(to - c.scrollTop) < 2) return;
      anim?.stop();
      anim = animate(c.scrollTop, to, {
        duration: DURATION,
        ease: EASE,
        onUpdate: (v) => (c.scrollTop = v),
        onComplete: () => {
          anim = null;
          cooldownUntil = performance.now() + COOLDOWN_MS;
        },
      });
    };

    const onWheel = (e: WheelEvent) => {
      if (!mq.matches || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      e.preventDefault();
      const now = performance.now();
      const sameGesture = now - lastWheelAt < GESTURE_GAP_MS;
      lastWheelAt = now;
      // Ignore the rest of a gesture (inertia) and anything while a glide runs.
      if (anim || sameGesture || now < cooldownUntil || Math.abs(e.deltaY) < 4) return;
      glideTo(targetFor(e.deltaY > 0 ? 1 : -1));
    };

    const onKey = (e: KeyboardEvent) => {
      if (!mq.matches || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, [contenteditable], [role=tablist], [role=radiogroup], [role=slider]")) return;
      const down = e.key === "PageDown" || e.key === "ArrowDown" || (e.key === " " && !e.shiftKey);
      const up = e.key === "PageUp" || e.key === "ArrowUp" || (e.key === " " && e.shiftKey);
      if (!down && !up && e.key !== "Home" && e.key !== "End") return;
      if (e.key === " " && el?.closest("button, a")) return; // Space activates buttons/links
      e.preventDefault();
      if (anim) return;
      if (e.key === "Home") return glideTo(0);
      if (e.key === "End") return glideTo(c.scrollHeight - c.clientHeight);
      glideTo(targetFor(down ? 1 : -1));
    };

    // In-page links (#how-it-works) glide too, on every screen size.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      const id = a?.getAttribute("href")?.slice(1);
      const dest = id ? document.getElementById(id)?.closest<HTMLElement>("[data-section]") : null;
      if (!dest) return;
      e.preventDefault();
      glideTo(dest.offsetTop);
    };

    // A touch or scrollbar drag takes over from a running glide.
    const stop = () => anim?.stop();

    c.addEventListener("wheel", onWheel, { passive: false });
    c.addEventListener("click", onClick);
    c.addEventListener("pointerdown", stop);
    c.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      anim?.stop();
      c.removeEventListener("wheel", onWheel);
      c.removeEventListener("click", onClick);
      c.removeEventListener("pointerdown", stop);
      c.removeEventListener("touchstart", stop);
      window.removeEventListener("keydown", onKey);
    };
  }, [containerRef, reduce]);
}

/**
 * A full-screen section whose content is tied to scroll position: it rises and
 * fades in as it enters, and lifts, fades and recedes slightly as it leaves.
 * `enter={false}` for the first section (already in view), `exit={false}` for the last.
 */
export function ScrollSection({
  containerRef,
  children,
  className,
  enter = true,
  exit = true,
}: {
  containerRef: RefObject<HTMLElement | null>;
  children: ReactNode;
  className?: string;
  enter?: boolean;
  exit?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // 0 = section's top at the screen's bottom, 1 = section's bottom at the screen's top.
  const { scrollYProgress: p } = useScroll({ container: containerRef, target: ref, offset: ["start end", "end start"] });

  // Settled while the section fills the screen; the exit starts a little earlier than
  // the enter finishes, so outgoing and incoming crossfade evenly mid-glide.
  const opacity = useTransform(p, [0, 0.35, 0.6, 1], [enter ? 0 : 1, 1, 1, exit ? 0 : 1]);
  const y = useTransform(p, [0, 0.35, 0.6, 1], [enter ? 90 : 0, 0, 0, exit ? -70 : 0]);
  const scale = useTransform(p, [0, 0.35, 0.6, 1], [enter ? 0.96 : 1, 1, 1, exit ? 0.95 : 1]);

  return (
    <div ref={ref} data-section className={cn("relative flex min-h-dvh flex-col", className)}>
      <motion.div
        className="flex flex-1 flex-col will-change-transform"
        style={reduce ? undefined : { opacity, y, scale, transformOrigin: "50% 50%" }}
      >
        {children}
      </motion.div>
    </div>
  );
}
