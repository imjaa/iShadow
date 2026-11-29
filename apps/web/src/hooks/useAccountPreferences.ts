import { useEffect, useState } from "react";

export interface AccountPreferences {
  dailyGoalMinutes: number;
  defaultLayout: "side-by-side" | "pip" | "stacked";
  autoMirrorCamera: boolean;
  countdownSeconds: number;
  echoCancellation: boolean;
  noiseSuppression: boolean;
  soundEffects: boolean;
  autoAdvance: boolean;
  showPhoneticHints: boolean;
  reminderEnabled: boolean;
  reminderTime: string;
}

const PREFS_KEY = "ishadow.account_preferences";

export const DEFAULT_ACCOUNT_PREFERENCES: AccountPreferences = {
  dailyGoalMinutes: 15,
  defaultLayout: "side-by-side",
  autoMirrorCamera: true,
  countdownSeconds: 3,
  echoCancellation: true,
  noiseSuppression: true,
  soundEffects: true,
  autoAdvance: false,
  showPhoneticHints: true,
  reminderEnabled: false,
  reminderTime: "20:00",
};

export function loadAccountPreferences(): AccountPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_ACCOUNT_PREFERENCES;
    return { ...DEFAULT_ACCOUNT_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_ACCOUNT_PREFERENCES;
  }
}

export function saveAccountPreferences(prefs: AccountPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    window.dispatchEvent(new CustomEvent("ishadow:preferences-changed", { detail: prefs }));
  } catch {
    // Ignore storage errors in private browsing
  }
}

export function useAccountPreferences() {
  const [preferences, setPreferences] = useState<AccountPreferences>(loadAccountPreferences);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<AccountPreferences>).detail;
      if (detail) setPreferences(detail);
      else setPreferences(loadAccountPreferences());
    };
    window.addEventListener("ishadow:preferences-changed", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("ishadow:preferences-changed", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  const update = (patch: Partial<AccountPreferences>) => {
    const next = { ...preferences, ...patch };
    setPreferences(next);
    saveAccountPreferences(next);
  };

  const reset = () => {
    setPreferences(DEFAULT_ACCOUNT_PREFERENCES);
    saveAccountPreferences(DEFAULT_ACCOUNT_PREFERENCES);
  };

  return { preferences, update, reset };
}
