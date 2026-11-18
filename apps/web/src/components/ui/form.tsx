import { AlertTriangle, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, useId, useState } from "react";
import { cn } from "@/lib/utils";

const inputClass =
  "h-11 w-full rounded-lg border bg-black/35 px-3.5 text-[15px] text-steel-50 placeholder:text-steel-600 transition-colors " +
  "focus:border-ember-500/70 focus:outline-none focus:ring-2 focus:ring-ember-500/20 disabled:opacity-50";

interface FieldProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  /** Right side of the label row (e.g. "Forgot password?"). */
  action?: ReactNode;
}

/** Labelled text input with inline validation message. Works with react-hook-form's register(). */
export const TextField = forwardRef<HTMLInputElement, FieldProps & InputHTMLAttributes<HTMLInputElement>>(
  ({ label, error, hint, action, className, type = "text", ...props }, ref) => {
    const id = useId();
    const [reveal, setReveal] = useState(false);
    const isPassword = type === "password";
    return (
      <div className={className}>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor={id} className="text-sm font-medium text-steel-200">
            {label}
          </label>
          {action}
        </div>
        <div className="relative">
          <input
            ref={ref}
            id={id}
            type={isPassword && reveal ? "text" : type}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
            className={cn(inputClass, error ? "border-blood/70" : "border-white/[0.09]", isPassword && "pr-11")}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setReveal((r) => !r)}
              className="absolute inset-y-0 right-0 grid w-11 place-items-center text-steel-500 hover:text-steel-200"
              aria-label={reveal ? "Hide password" : "Show password"}
            >
              {reveal ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          )}
        </div>
        {error ? (
          <p id={`${id}-err`} className="mt-1.5 text-xs text-blood" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p id={`${id}-hint`} className="mt-1.5 text-xs text-steel-500">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);
TextField.displayName = "TextField";

export const SelectField = forwardRef<HTMLSelectElement, FieldProps & SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }>(
  ({ label, error, hint, className, children, ...props }, ref) => {
    const id = useId();
    return (
      <div className={className}>
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-steel-200">
          {label}
        </label>
        <select
          ref={ref}
          id={id}
          aria-invalid={!!error}
          className={cn(inputClass, "appearance-none bg-[length:16px_16px] bg-[position:right_12px_center] bg-no-repeat pr-10", error ? "border-blood/70" : "border-white/[0.09]")}
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%237d828c' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
          }}
          {...props}
        >
          {children}
        </select>
        {error ? <p className="mt-1.5 text-xs text-blood">{error}</p> : hint ? <p className="mt-1.5 text-xs text-steel-500">{hint}</p> : null}
      </div>
    );
  },
);
SelectField.displayName = "SelectField";

export function FormAlert({ kind = "error", children }: { kind?: "error" | "success" | "info"; children: ReactNode }) {
  const Icon = kind === "success" ? CheckCircle2 : AlertTriangle;
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm",
        kind === "error" && "border-blood/35 bg-blood/10 text-steel-100",
        kind === "success" && "border-emerald-500/30 bg-emerald-500/10 text-steel-100",
        kind === "info" && "border-white/10 bg-white/[0.04] text-steel-200",
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", kind === "error" ? "text-blood" : kind === "success" ? "text-emerald-400" : "text-steel-400")} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function Divider({ children }: { children: ReactNode }) {
  return (
    <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-steel-600">
      <span className="h-px flex-1 bg-white/[0.08]" />
      {children}
      <span className="h-px flex-1 bg-white/[0.08]" />
    </div>
  );
}
