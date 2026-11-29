import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Generated gradient avatar, unique per identifier. */
export const fallbackAvatarUrl = (identifier: string) => `https://avatar.vercel.sh/${encodeURIComponent(identifier)}`;

/**
 * Round user avatar with a prioritized fallback chain (each step tried once):
 * 1. `imageUrl` (custom uploaded profile photo), if set;
 * 2. a generated gradient from avatar.vercel.sh, seeded by `identifier`;
 * 3. `fallbackImageUrl` (e.g. Google profile photo), if avatar.vercel.sh fails;
 * 4. the user's initials on an ember gradient (when offline or all images fail).
 *
 * Pass the user's id as `identifier`, not their email: it's sent to a third party in the URL.
 */
export function UserAvatar({
  imageUrl,
  fallbackImageUrl,
  identifier,
  name,
  alt = "",
  size = 40,
  className,
}: {
  /** Custom uploaded profile photo URL. */
  imageUrl?: string | null;
  /** Secondary photo URL (e.g. OAuth/Google photo), used if the generated avatar fails. */
  fallbackImageUrl?: string | null;
  /** Seeds the generated avatar. Use the user id. */
  identifier?: string | null;
  /** Used for the initials fallback. */
  name?: string | null;
  alt?: string;
  /** Diameter in px. */
  size?: number;
  className?: string;
}) {
  const seed = identifier || "user";
  const candidates = [imageUrl, fallbackAvatarUrl(seed), fallbackImageUrl].filter((u): u is string => !!u);
  const [index, setIndex] = useState(0);

  // A new photo (e.g. just uploaded) or a different user starts over from the top.
  useEffect(() => setIndex(0), [imageUrl, fallbackImageUrl, seed]);

  const box = { width: size, height: size };
  const src = candidates[index];

  if (!src) {
    const initials = (name ?? "")
      .split(/\s+/)
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
    return (
      <span
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        style={{ ...box, fontSize: Math.max(10, Math.round(size * 0.38)) }}
        className={cn("grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-ember-500 to-ember-700 font-semibold text-void", className)}
      >
        {initials || "?"}
      </span>
    );
  }

  return (
    <img
      key={src}
      src={src}
      alt={alt}
      width={size}
      height={size}
      style={box}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setIndex((i) => i + 1)}
      className={cn("shrink-0 rounded-full bg-slate object-cover", className)}
    />
  );
}
