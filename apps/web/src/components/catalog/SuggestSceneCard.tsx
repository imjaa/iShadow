import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CheckCircle2, Lightbulb, Loader2, Send, X } from "lucide-react";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { useLocation } from "react-router";
import { useSuggestCard } from "@/hooks/useSuggestCard";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Router state set by the sidebar's "Suggest a scene" button: focus the input on arrival. */
export const FOCUS_SUGGEST = "focusSuggest";

/**
 * "Got a scene in mind?": a one-line form that sends a movie/TV scene request.
 * Closing it (× on hover) hides it and moves a "Suggest a scene" button into the sidebar.
 */
export function SuggestSceneCard() {
  const { dismissed, dismiss } = useSuggestCard();
  const reduce = useReducedMotion();
  const location = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const ids = { title: useId(), hint: useId(), error: useId() };
  const [text, setText] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "sending" | "sent" } | { kind: "error"; message: string }>({ kind: "idle" });

  // Arrived from the sidebar button: bring the card into view and focus the field.
  const wantsFocus = !!(location.state as Record<string, unknown> | null)?.[FOCUS_SUGGEST];
  useEffect(() => {
    if (!wantsFocus || dismissed) return;
    const el = inputRef.current;
    el?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    el?.focus({ preventScroll: true });
  }, [wantsFocus, dismissed, location.key, reduce]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (value.length < 3) {
      setState({ kind: "error", message: "Tell us a bit more: the movie or show, and the scene." });
      inputRef.current?.focus();
      return;
    }
    setState({ kind: "sending" });
    try {
      await api.suggestScene(value);
      setText("");
      setState({ kind: "sent" });
    } catch (err) {
      setState({ kind: "error", message: errorMessage(err) });
    }
  };

  return (
    <AnimatePresence initial={false}>
      {!dismissed && (
        <motion.section
          key="suggest"
          aria-labelledby={ids.title}
          // No clipping wrapper (it squared off the card's glow): a plain fade/lift.
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="group relative"
        >
          {/* Close: a small round button centred on the card's top-right corner arc
              (inset r·(1 − 1/√2) ≈ 4.7px for the 16px radius). Shown on hover/focus. */}
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close suggestion card"
            className="absolute -right-[7px] -top-[7px] z-10 grid size-6 place-items-center rounded-full border border-ember-500/50 bg-night text-steel-300 opacity-0 shadow-[0_2px_8px_theme(colors.void/60%)] transition-[opacity,color,background-color] duration-fast hover:bg-iron hover:text-steel-50 focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100"
          >
            <X className="size-3" strokeWidth={2.5} aria-hidden />
          </button>

          <div className="relative isolate overflow-hidden rounded-2xl border border-ember-500/50 bg-gradient-to-r from-iron/90 via-night/90 to-night/90 p-5 shadow-[0_0_0_1px_theme(colors.ember.500/10%),0_0_40px_-12px_theme(colors.ember.500/45%)] sm:p-6">
            {/* warm wash from the right edge */}
            <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-2/3 bg-[radial-gradient(ellipse_at_100%_50%,theme(colors.ember.500/14%),transparent_65%)]" />

            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:gap-8">
              <div className="flex items-center gap-4 lg:w-[22rem] lg:shrink-0">
                <span className="grid size-14 shrink-0 place-items-center text-ember-400 [filter:drop-shadow(0_0_12px_theme(colors.ember.500/55%))]">
                  <Lightbulb className="size-10" strokeWidth={1.5} aria-hidden />
                </span>
                <div className="min-w-0">
                  <h2 id={ids.title} className="font-display text-2xl leading-none tracking-display text-steel-50 sm:text-[1.75rem]">
                    Got a scene in mind?
                  </h2>
                  <p id={ids.hint} className="mt-1.5 text-sm text-steel-300">
                    Suggest a movie or TV scene you'd like to practice.
                  </p>
                </div>
              </div>

              <form onSubmit={submit} noValidate className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <label className="relative block">
                    <span className="sr-only">Scene suggestion</span>
                    <input
                      ref={inputRef}
                      value={text}
                      onChange={(e) => {
                        setText(e.target.value);
                        if (state.kind !== "idle" && state.kind !== "sending") setState({ kind: "idle" });
                      }}
                      maxLength={200}
                      placeholder={'e.g. "The Dark Knight – Why so serious?"'}
                      aria-describedby={state.kind === "error" ? `${ids.hint} ${ids.error}` : ids.hint}
                      aria-invalid={state.kind === "error" || undefined}
                      disabled={state.kind === "sending"}
                      className={cn(
                        // One focus indicator: the orange border + a soft halo (the global focus ring's offset drew a second line).
                        "h-12 w-full rounded-xl border bg-void/60 px-4 text-[15px] text-steel-50 placeholder:text-steel-500 transition-[border-color,box-shadow] focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 disabled:opacity-60",
                        state.kind === "error" ? "border-blood/70 focus:shadow-[0_0_0_3px_theme(colors.blood/15%)]" : "border-white/[0.1] hover:border-white/[0.18] focus:border-ember-500/70 focus:shadow-[0_0_0_3px_theme(colors.ember.500/15%)]",
                      )}
                    />
                  </label>
                  <p id={ids.error} role="status" aria-live="polite" className="min-h-0 text-sm empty:hidden">
                    {state.kind === "error" && <span className="mt-2 block text-blood">{state.message}</span>}
                    {state.kind === "sent" && (
                      <span className="mt-2 flex items-center gap-1.5 text-moss">
                        <CheckCircle2 className="size-4" aria-hidden /> Thanks! We'll look into adding it.
                      </span>
                    )}
                  </p>
                </div>
                <button type="submit" disabled={state.kind === "sending"} className="btn-primary h-12 shrink-0 px-6 text-[15px] disabled:opacity-70">
                  {state.kind === "sending" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
                  Send suggestion
                </button>
              </form>
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
