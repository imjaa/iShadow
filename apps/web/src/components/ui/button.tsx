import { type VariantProps, cva } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { type ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  [
    "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium",
    "transition-[background-color,border-color,color,box-shadow,transform,filter] duration-fast ease-out",
    "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 aria-busy:cursor-progress",
    "[&_svg]:size-4 [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        /** The primary action. One per view. */
        default: "bg-ember-500 text-void shadow-ember hover:bg-ember-400 active:bg-ember-600",
        secondary: "border border-glass bg-slate text-steel-100 hover:border-glass-hover hover:bg-rune",
        outline: "border border-rune text-steel-200 hover:border-steel-600 hover:bg-white/[0.04] hover:text-steel-50",
        ghost: "text-steel-300 hover:bg-white/[0.06] hover:text-steel-50",
        glass: "glass text-steel-100 hover:border-glass-hover hover:bg-night/80",
        destructive: "bg-crimson text-steel-50 hover:brightness-110 active:brightness-95",
        /** Start/stop recording. Unmistakable: crimson with a glow. */
        record: "bg-crimson font-semibold text-steel-50 shadow-record hover:brightness-110 active:brightness-95",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        default: "h-10 px-4",
        lg: "h-12 px-6 text-base",
        icon: "size-10",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  /** Shows a spinner, keeps the button's width and blocks clicks. */
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, disabled, children, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {loading ? (
        <>
          {/* Keep the label in the layout so the width doesn't jump. */}
          <span className="invisible inline-flex items-center gap-2">{children}</span>
          <Loader2 className="absolute animate-spin" aria-hidden />
        </>
      ) : (
        children
      )}
    </button>
  ),
);
Button.displayName = "Button";
