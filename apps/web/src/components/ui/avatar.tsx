import { cn } from "@/lib/utils";

/** Round avatar: the photo if there is one, else initials on an ember gradient. */
export function Avatar({ name, src, className }: { name: string; src?: string | null; className?: string }) {
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return src ? (
    <img src={src} alt="" className={cn("rounded-full object-cover", className)} referrerPolicy="no-referrer" />
  ) : (
    <span className={cn("grid place-items-center rounded-full bg-gradient-to-br from-ember-500 to-ember-700 font-semibold text-void", className)}>{initials || "?"}</span>
  );
}
