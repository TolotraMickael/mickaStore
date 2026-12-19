import { create } from "zustand";

type Theme = "light" | "dark";

const STORAGE_KEY = "theme";

function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  const admin =
    typeof window !== "undefined" && /^\/admin(?:\/|$)/.test(window.location.pathname);
  document.documentElement.classList.toggle("dark", theme === "dark");
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute(
      "content",
      theme === "dark" ? (admin ? "#0c0c0f" : "#121212") : "#E1306C",
    );
}

function readStoredTheme(): Theme {
  if (typeof window === "undefined") return "light";
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === "light" || stored === "dark") return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

interface ThemeState {
  theme: Theme;
  initialized: boolean;
  toggle: () => void;
  setTheme: (theme: Theme) => void;
  initTheme: () => void;
}

const initialThemeClient: Theme = readStoredTheme();

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: initialThemeClient,
  initialized: false,
  toggle: () => {
    const next: Theme = get().theme === "dark" ? "light" : "dark";
    if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, next);
    applyTheme(next);
    set({ theme: next });
  },
  setTheme: (theme) => {
    if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, theme);
    applyTheme(theme);
    set({ theme });
  },
  initTheme: () => {
    if (typeof window === "undefined") return;
    const theme = readStoredTheme();
    applyTheme(theme);
    set({ theme, initialized: true });
  },
}));
