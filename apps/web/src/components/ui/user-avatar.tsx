import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Generated gradient avatar, unique per identifier. */
export const fallbackAvatarUrl = (identifier: string) => `https://avatar.vercel.sh/${encodeURIComponent(identifier)}`;

type Stage = "photo" | "generated" | "initials";

/**
 * Round user avatar with a three-step fallback, each step tried once (no error loops):
 * 1. `imageUrl` (the uploaded or Google profile photo), if there is one;
 * 2. a generated gradient from avatar.vercel.sh, seeded by `identifier`;
 * 3. the user's initials on an ember gradient (when offline or that service fails).
 *
 * Pass the user's id as `identifier`, not their email: it's sent to a third party in the URL.
 */
export function UserAvatar({
  imageUrl,
  identifier,
  name,
  alt = "",
  size = 40,
  className,
}: {
  imageUrl?: string | null;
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
  const first: Stage = imageUrl ? "photo" : "generated";
  const [stage, setStage] = useState<Stage>(first);

  // A new photo (e.g. just uploaded) or a different user starts over from the top.
  useEffect(() => setStage(first), [first, imageUrl, seed]);

  const box = { width: size, height: size };

  if (stage === "initials") {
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
      key={stage}
      src={stage === "photo" ? imageUrl! : fallbackAvatarUrl(seed)}
      alt={alt}
      width={size}
      height={size}
      style={box}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setStage((s) => (s === "photo" ? "generated" : "initials"))}
      className={cn("shrink-0 rounded-full bg-slate object-cover", className)}
    />
  );
}
