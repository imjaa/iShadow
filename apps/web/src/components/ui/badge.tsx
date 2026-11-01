import { type VariantProps, cva } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import type { Difficulty } from "@shadowspeak/shared";
import { SignalHigh, SignalLow, SignalMedium } from "lucide-react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
  {
    variants: {
      variant: {
        default: "bg-white/[0.06] text-steel-200 border border-white/[0.08]",
        beginner: "bg-moss/10 text-moss border border-moss/25",
        intermediate: "bg-ember-500/10 text-ember-400 border border-ember-500/25",
        advanced: "bg-blood/10 text-blood border border-blood/30",
        live: "bg-blood text-steel-50",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

const DIFFICULTY_ICON = { beginner: SignalLow, intermediate: SignalMedium, advanced: SignalHigh } as const;

export function DifficultyBadge({ difficulty, className }: { difficulty: Difficulty; className?: string }) {
  const Icon = DIFFICULTY_ICON[difficulty];
  return (
    <Badge variant={difficulty} className={className}>
      <Icon className="size-3.5" strokeWidth={2.5} />
      {difficulty}
    </Badge>
  );
}
