import { useCallback, useEffect, useState } from "react";

const KEY = "ishadow:last-scene";
const EVENT = "ishadow:last-scene";

export interface LastScene {
  slug: string;
  title: string;
}

function read(): LastScene | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as LastScene | null;
    return v && typeof v.slug === "string" && typeof v.title === "string" ? v : null;
  } catch {
    return null; // storage blocked (private mode) or bad JSON: just no "continue" target
  }
}

/**
 * The last scene this browser opened, for "Continue practicing". A per-viewer
 * convenience kept in localStorage, so it works for guests too. Falls back to
 * null when storage is unavailable.
 */
export function useLastScene() {
  const [last, setLast] = useState<LastScene | null>(read);

  useEffect(() => {
    const sync = () => setLast(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync); // other tabs
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const remember = useCallback((scene: LastScene) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(scene));
      window.dispatchEvent(new Event(EVENT));
    } catch {
      /* storage unavailable: nothing to remember */
    }
  }, []);

  return { last, remember };
}
