import { animate, motion, useReducedMotion, useScroll, useTransform, type AnimationPlaybackControls } from "framer-motion";
import { type ReactNode, type RefObject, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const EASE = [0.65, 0, 0.35, 1] as const; // motion.easing.inOut
const DURATION = 0.9;

/**
 * Free scrolling stays native (no paging, no snapping). Only in-page links such as
 * the nav's "How it works" glide to their section with an eased animation; any
 * wheel, touch or drag takes over immediately. Reduced motion jumps instead.
 */
export function useSmoothAnchors(containerRef: RefObject<HTMLElement | null>) {
  const reduce = useReducedMotion();

  useEffect(() => {
    const c = containerRef.current;
    if (!c) return;
    let anim: AnimationPlaybackControls | null = null;

    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
      const id = a?.getAttribute("href")?.slice(1);
      const dest = id ? document.getElementById(id)?.closest<HTMLElement>("[data-section]") : null;
      if (!dest) return;
      e.preventDefault();
      anim?.stop();
      if (reduce) {
        c.scrollTop = dest.offsetTop;
        return;
      }
      anim = animate(c.scrollTop, dest.offsetTop, { duration: DURATION, ease: EASE, onUpdate: (v) => (c.scrollTop = v) });
    };
    const stop = () => anim?.stop();

    c.addEventListener("click", onClick);
    c.addEventListener("wheel", stop, { passive: true });
    c.addEventListener("touchstart", stop, { passive: true });
    c.addEventListener("pointerdown", stop);
    return () => {
      anim?.stop();
      c.removeEventListener("click", onClick);
      c.removeEventListener("wheel", stop);
      c.removeEventListener("touchstart", stop);
      c.removeEventListener("pointerdown", stop);
    };
  }, [containerRef, reduce]);
}

/**
 * A full-screen section whose content is tied to scroll position: it eases up and
 * brightens as it enters, and dims slightly as it leaves. Kept gentle so every
 * section stays readable while you scroll through it.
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

  // Fully settled for most of the range; never fades below 35%, so content is always visible.
  const opacity = useTransform(p, [0, 0.25, 0.75, 1], [enter ? 0.35 : 1, 1, 1, exit ? 0.35 : 1]);
  const y = useTransform(p, [0, 0.25, 0.75, 1], [enter ? 40 : 0, 0, 0, exit ? -30 : 0]);
  const scale = useTransform(p, [0, 0.25, 0.75, 1], [enter ? 0.985 : 1, 1, 1, exit ? 0.985 : 1]);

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
