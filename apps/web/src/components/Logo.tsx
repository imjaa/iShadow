import { useId } from "react";
import { Link } from "react-router";
import { cn } from "@/lib/utils";

/**
 * The iShadow mark: three rising voice bars (gold → ember) and a frost play
 * triangle. Inline SVG so it stays crisp at any size; gradient ids are unique per
 * instance because several logos can be on one page.
 * Source: brand file ishadow.svg (viewBox cropped to the artwork).
 */
export function LogoMark({ className }: { className?: string }) {
  const id = useId();
  const g = `${id}-bars`;
  return (
    <svg viewBox="80 40 344 246" className={cn("h-7 w-auto shrink-0", className)} aria-hidden focusable="false">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFD21A" />
          <stop offset="0.58" stopColor="#FF8A00" />
          <stop offset="1" stopColor="#FF4B12" />
        </linearGradient>
      </defs>
      <rect x="86" y="136" width="42" height="70" rx="21" fill={`url(#${g})`} />
      <rect x="143" y="91" width="46" height="160" rx="23" fill={`url(#${g})`} />
      <rect x="205" y="45" width="50" height="236" rx="25" fill={`url(#${g})`} />
      <path d="M289 101C289 82 310 72 326 83L405 137C423 149 423 171 405 183L326 237C310 248 289 238 289 219Z" fill="#27B9F2" />
    </svg>
  );
}

/**
 * Logo link (landing page by default; the app sidebar points it at /scenes): the mark plus the wordmark.
 * - default: "iSHADOW" in the display face (Bebas Neue is caps-only)
 * - `wordmark="mixed"`: "iShadow" in Inter, for UI chrome like the sidebar
 * - `markOnly`: the mark alone (collapsed sidebar)
 * Size it with a text-* class: the mark scales with the font size.
 */
export function Logo({
  className,
  markOnly = false,
  wordmark = "display",
  to = "/",
}: {
  className?: string;
  markOnly?: boolean;
  wordmark?: "display" | "mixed";
  /** Where the logo leads. */
  to?: string;
}) {
  return (
    <Link
      to={to}
      aria-label="iShadow home"
      className={cn("inline-flex items-center gap-2 font-display text-2xl leading-none tracking-display text-steel-50", className)}
    >
      <LogoMark className="h-[1.15em]" />
      {!markOnly &&
        (wordmark === "mixed" ? (
          <span className="font-sans font-bold tracking-tight">
            <span className="text-ember-500">i</span>Shadow
          </span>
        ) : (
          <span className="translate-y-[0.06em]">
            <span className="text-ember-500">i</span>SHADOW
          </span>
        ))}
    </Link>
  );
}
