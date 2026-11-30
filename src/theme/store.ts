// Theme store: bridges the design system's dark/light state into the React tree.
// Talks only to <html className> and localStorage. No business logic.

import { create } from "zustand";

export type Theme = "light" | "dark";
export type ThemePreference = "system" | "light" | "dark";

function resolvePreference(): ThemePreference {
  if (typeof window === "undefined") return "system";
  const stored = localStorage.getItem("snapshort-theme");
  if (stored === "light" || stored === "dark") return stored;
  return "system";
}

function resolveTheme(pref: ThemePreference): Theme {
  if (pref === "light" || pref === "dark") return pref;
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyPreference(pref: ThemePreference): Theme {
  const effective = resolveTheme(pref);
  if (typeof document !== "undefined") {
    document.documentElement.className = effective;
  }
  if (typeof localStorage !== "undefined") {
    if (pref === "system") {
      localStorage.removeItem("snapshort-theme");
    } else {
      localStorage.setItem("snapshort-theme", pref);
    }
  }
  return effective;
}

interface ThemeState {
  theme: Theme;
  preference: ThemePreference;
  toggle: () => void;
  set: (t: Theme) => void;
  setPreference: (pref: ThemePreference) => void;
}

const initialPref = resolvePreference();

export const useTheme = create<ThemeState>((set, get) => ({
  theme: resolveTheme(initialPref),
  preference: initialPref,

  toggle: () => {
    const next: Theme = get().theme === "dark" ? "light" : "dark";
    applyPreference(next);
    set({ theme: next, preference: next });
  },

  set: (t: Theme) => {
    applyPreference(t);
    set({ theme: t, preference: t });
  },

  setPreference: (pref: ThemePreference) => {
    const effective = applyPreference(pref);
    set({ theme: effective, preference: pref });
  },
}));

// OS preference listener — keeps the theme in sync when set to system.
if (typeof window !== "undefined") {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", (e) => {
    if (useTheme.getState().preference === "system") {
      const effective: Theme = e.matches ? "dark" : "light";
      document.documentElement.className = effective;
      useTheme.setState({ theme: effective });
    }
  });
}
