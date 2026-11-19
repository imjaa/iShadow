import { type VariantProps, cva } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import type { Difficulty } from "@ishadow/shared";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase leading-5 tracking-wide",
  {
    variants: {
      variant: {
        default: "border-white/[0.08] bg-white/[0.06] text-steel-200",
        beginner: "border-moss/25 bg-moss/10 text-moss",
        intermediate: "border-ember-500/25 bg-ember-500/10 text-ember-400",
        advanced: "border-blood/30 bg-blood/10 text-blood",
        accent: "border-ember-500/25 bg-ember-500/15 text-ember-400",
        live: "border-transparent bg-crimson text-steel-50",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

/** Glowing status dot, colored to match the badge. */
const DOT = {
  default: "bg-steel-300",
  beginner: "bg-moss shadow-[0_0_8px_1px] shadow-moss/70",
  intermediate: "bg-ember-500 shadow-[0_0_8px_1px] shadow-ember-500/70",
  advanced: "bg-blood shadow-[0_0_8px_1px] shadow-blood/70",
  accent: "bg-ember-500 shadow-[0_0_8px_1px] shadow-ember-500/70",
  live: "bg-steel-50 anim-rec",
} as const;

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {
  /** Show a leading status dot. */
  dot?: boolean;
}

export function Badge({ className, variant, dot, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", DOT[variant ?? "default"])} />}
      {children}
    </span>
  );
}

export function DifficultyBadge({ difficulty, className }: { difficulty: Difficulty; className?: string }) {
  return (
    <Badge variant={difficulty} dot className={className}>
      <span className="sr-only">Difficulty: </span>
      {difficulty}
    </Badge>
  );
}
