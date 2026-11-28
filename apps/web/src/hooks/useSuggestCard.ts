import { useCallback, useEffect, useState } from "react";

const KEY = "ishadow:suggest-dismissed";
const EVENT = "ishadow:suggest-dismissed";

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false; // storage blocked: the card simply shows
  }
}

function write(dismissed: boolean) {
  try {
    if (dismissed) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable: only this page view remembers */
  }
  window.dispatchEvent(new CustomEvent<boolean>(EVENT, { detail: dismissed }));
}

/**
 * Whether the "Got a scene in mind?" card was closed. While it is, the sidebar
 * shows a "Suggest a scene" button that brings it back. A per-viewer preference
 * in localStorage, shared between the card and the sidebar through an event.
 */
export function useSuggestCard() {
  const [dismissed, setDismissed] = useState(read);

  useEffect(() => {
    const onLocal = (e: Event) => setDismissed((e as CustomEvent<boolean>).detail);
    const onOtherTab = () => setDismissed(read());
    window.addEventListener(EVENT, onLocal);
    window.addEventListener("storage", onOtherTab);
    return () => {
      window.removeEventListener(EVENT, onLocal);
      window.removeEventListener("storage", onOtherTab);
    };
  }, []);

  const dismiss = useCallback(() => write(true), []);
  const restore = useCallback(() => write(false), []);
  return { dismissed, dismiss, restore };
}
