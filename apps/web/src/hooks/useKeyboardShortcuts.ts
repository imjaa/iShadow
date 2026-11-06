import { useEffect, useRef } from "react";

export type ShortcutMap = Partial<Record<"Space" | "ArrowLeft" | "ArrowRight" | "KeyL" | "KeyR" | "Escape", () => void>>;

const isTypingTarget = (el: EventTarget | null) =>
  el instanceof HTMLElement &&
  (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

/** Global shortcuts. Ignored while typing or with modifier keys held. */
export function useKeyboardShortcuts(map: ShortcutMap, enabled = true) {
  const mapRef = useRef(map);
  mapRef.current = map;

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      const handler = mapRef.current[e.code as keyof ShortcutMap];
      if (!handler) return;
      if (e.code === "Space" && e.repeat) return e.preventDefault();
      e.preventDefault();
      handler();
    };
    // Stop a focused <button> from also "clicking" on Space keyup.
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" && e.target instanceof HTMLButtonElement) e.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [enabled]);
}
