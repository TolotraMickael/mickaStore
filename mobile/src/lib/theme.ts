import { useEffect, useState } from "react";
import { Platform, useColorScheme } from "react-native";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  muted: string;
  border: string;
  rose: string;
  purple: string;
  orange: string;
  green: string;
  yellow: string;
  red: string;
  blue: string;
  roseSoft: string;
  overlay: string;
  onRose: string;
}

/** Palette `instagram.*` conservée depuis le site historique. */
export const LIGHT: Palette = {
  bg: "#FFFFFF",
  surface: "#FFFFFF",
  surfaceAlt: "#F7F7F7",
  text: "#262626",
  muted: "#8E8E8E",
  border: "#DFDFDF",
  rose: "#E1306C",
  purple: "#833AB4",
  orange: "#F77737",
  green: "#34C759",
  yellow: "#FF9500",
  red: "#FF3B30",
  blue: "#0095F6",
  roseSoft: "#FDECF2",
  overlay: "rgba(0,0,0,0.45)",
  onRose: "#FFFFFF",
};

export const DARK: Palette = {
  bg: "#0B0B0F",
  surface: "#16161C",
  surfaceAlt: "#1E1E26",
  text: "#F5F5F7",
  muted: "#9A9AA5",
  border: "#2A2A33",
  rose: "#F06292",
  purple: "#B06CE0",
  orange: "#FF9257",
  green: "#4CD964",
  yellow: "#FFB340",
  red: "#FF6B60",
  blue: "#4FB3FF",
  roseSoft: "#34101F",
  overlay: "rgba(0,0,0,0.65)",
  onRose: "#FFFFFF",
};

type ThemeMode = "auto" | "light" | "dark";

interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: "auto",
      setMode: (mode) => set({ mode }),
    }),
    {
      name: "mickastore_theme",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

export function useTheme(): { colors: Palette; dark: boolean; mode: ThemeMode } {
  const system = useColorScheme();
  const mode = useThemeStore((state) => state.mode);
  const [hydrated, setHydrated] = useState(() => !Platform.OS || Platform.OS !== "web");
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const api = useThemeStore.persist;
    if (api?.hasHydrated?.()) {
      setHydrated(true);
      return;
    }
    const unsub = api?.onFinishHydration?.(() => setHydrated(true));
    return () => unsub?.();
  }, []);
  const effectiveMode = Platform.OS === "web" && !hydrated ? "light" : mode;
  const dark = effectiveMode === "auto" ? system === "dark" : effectiveMode === "dark";
  return { colors: dark ? DARK : LIGHT, dark, mode: effectiveMode };
}

export const gradients = {
  brand: ["#E1306C", "#833AB4"] as const,
  coin: ["#F77737", "#E1306C"] as const,
  fresh: ["#34C759", "#0095F6"] as const,
};
