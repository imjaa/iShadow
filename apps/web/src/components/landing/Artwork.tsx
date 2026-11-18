import { cn } from "@/lib/utils";

/**
 * Responsive artwork from public/images/. Each image ships as
 * <name>.webp (1672 px) plus <name>-960.webp and <name>-640.webp, so
 * browsers download only the size they need.
 * `position` picks the focal point when the frame crops the image.
 */
export function Artwork({
  name,
  className,
  position = "50% 50%",
  sizes = "100vw",
  priority = false,
}: {
  /** Base file name in public/images, without extension. */
  name: "shadowspeak-castle-background" | "shadowspeak-first-scene-cta-background";
  className?: string;
  /** CSS object-position, e.g. "62% 45%". */
  position?: string;
  /** How wide the image renders (lets the browser pick the right file). */
  sizes?: string;
  /** Above-the-fold: load immediately with high priority. */
  priority?: boolean;
}) {
  const base = `/images/${name}`;
  return (
    <img
      src={`${base}.webp`}
      srcSet={`${base}-640.webp 640w, ${base}-960.webp 960w, ${base}.webp 1672w`}
      sizes={sizes}
      width={1672}
      height={941}
      alt=""
      decoding="async"
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      className={cn("object-cover", className)}
      style={{ objectPosition: position }}
    />
  );
}
