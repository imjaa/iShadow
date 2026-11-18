import type { CSSProperties } from "react";

/** Drifting ember particles over imagery. Purely decorative; frozen when reduced motion is on. */
export function Embers({ className, count = 22 }: { className?: string; count?: number }) {
  const dots = Array.from({ length: count }, (_, i) => ({
    cx: 30 + ((i * 97) % 940),
    cy: 420 + ((i * 53) % 260),
    r: 1 + (i % 3) * 0.7,
    d: 5 + (i % 5),
    delay: (i * 0.73) % 6,
  }));
  return (
    <svg className={className} viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g fill="#ffb15c">
        {dots.map((e, i) => (
          <circle
            key={i}
            cx={e.cx}
            cy={e.cy}
            r={e.r}
            className="anim-ember"
            style={{ "--d": `${e.d}s`, "--delay": `-${e.delay}s` } as CSSProperties}
          />
        ))}
      </g>
    </svg>
  );
}
