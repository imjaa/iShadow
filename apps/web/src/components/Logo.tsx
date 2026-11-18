import { Link } from "react-router";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link to="/" aria-label="ShadowSpeak home" className={cn("font-display text-2xl leading-none tracking-display text-steel-50", className)}>
      SHADOW<span className="text-ember-500">SPEAK</span>
    </Link>
  );
}
