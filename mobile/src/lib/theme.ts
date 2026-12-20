import { useEffect, useState } from "react";
import { Platform, useColorScheme } from "react-native";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Palette canonique MickaStore (identique web/mobile).
 * Les composants doivent utiliser uniquement ces tokens.
 */
export const palette = {
  brand: {
    purple: "#833AB4",
    rose: "#E1306C",
    roseHover: "#C92A60",
    orange: "#F77737",
    blue: "#0095F6",
    green: "#34C759",
    yellow: "#FF9500",
    red: "#FF3B30",
    coral: "#F43F5E",
    amber: "#F59E0B",
    whatsapp: "#25D366",
    onSolid: "#FFFFFF",
  },
  gradient: {
    brand: ["#833AB4", "#E1306C", "#F77737"] as const,
    brandSoft: ["#833AB41A", "#E1306C1A", "#F777371A"] as const,
  },
  overlay: {
    soft: "#0000000D",
    medium: "#00000073",
    strong: "#000000B3",
  },
  wallet: {
    cardFrom: "#232126",
    cardVia: "#1C191F",
    cardTo: "#13141C",
    glowSunset: "#FB923C",
    glowCoral: "#F43F5E",
    glowRose: "#E11D48",
    glowRoseDeep: "#BE123C",
    glowIndigo: "#4338CA",
    glowIndigoDeep: "#1E1B4B",
    chipLight: "#F3D078",
    chipMid: "#D49B35",
    chipDark: "#9C6B19",
    chipStroke: "#5C3D0C",
    vipBg: "#2A2112",
    vipBorder: "#7C5D1C",
    vipText: "#FBBF24",
    text: "#FFFFFF",
    textMuted: "#D4D4D8",
    textSoft: "#A1A1AA",
  },
  light: {
    bg: {
      page: "#FFFFFF",
      surface: "#FFFFFF",
      surfaceAlt: "#F7F7F7",
      input: "#FFFFFF",
      overlay: "#00000073",
    },
    text: {
      primary: "#262626",
      secondary: "#52525B",
      muted: "#8E8E8E",
      inverse: "#FFFFFF",
    },
    border: {
      default: "#DFDFDF",
      strong: "#D4D4D8",
      focus: "#E1306C",
    },
    status: {
      success: "#16A34A",
      successBg: "#ECFDF5",
      successBorder: "#BBF7D0",
      warning: "#D97706",
      warningBg: "#FFFBEB",
      warningBorder: "#FDE68A",
      danger: "#DC2626",
      dangerBg: "#FEF2F2",
      dangerBorder: "#FECACA",
      info: "#0284C7",
      infoBg: "#F0F9FF",
      infoBorder: "#BAE6FD",
    },
    payment: {
      mvola: "#A16207",
      mvolaBg: "#FEFCE8",
      mvolaBorder: "#FDE68A",
      orange: "#C2410C",
      orangeBg: "#FFF7ED",
      orangeBorder: "#FED7AA",
      airtel: "#B91C1C",
      airtelBg: "#FEF2F2",
      airtelBorder: "#FECACA",
    },
    shadow: {
      card: "#0000001F",
      focus: "#E1306C33",
    },
  },
  dark: {
    bg: {
      page: "#0C0C0F",
      surface: "#16161A",
      surfaceAlt: "#101014",
      input: "#0E0E11",
      overlay: "#000000A6",
    },
    text: {
      primary: "#F4F4F5",
      secondary: "#D4D4D8",
      muted: "#A1A1AA",
      inverse: "#0C0C0F",
    },
    border: {
      default: "#26262C",
      strong: "#3A3A44",
      focus: "#E1306C",
    },
    status: {
      success: "#34D399",
      successBg: "#102A20",
      successBorder: "#166534",
      warning: "#FBBF24",
      warningBg: "#2A1F0A",
      warningBorder: "#92400E",
      danger: "#F87171",
      dangerBg: "#2A1214",
      dangerBorder: "#991B1B",
      info: "#38BDF8",
      infoBg: "#0C2233",
      infoBorder: "#075985",
    },
    payment: {
      mvola: "#FACC15",
      mvolaBg: "#292211",
      mvolaBorder: "#854D0E",
      orange: "#F97316",
      orangeBg: "#291A11",
      orangeBorder: "#9A3412",
      airtel: "#EF4444",
      airtelBg: "#291315",
      airtelBorder: "#991B1B",
    },
    shadow: {
      card: "#00000099",
      focus: "#E1306C59",
    },
  },
} as const;

export interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  input: string;
  text: string;
  muted: string;
  border: string;
  borderStrong: string;
  rose: string;
  roseHover: string;
  purple: string;
  orange: string;
  green: string;
  yellow: string;
  red: string;
  blue: string;
  roseSoft: string;
  overlay: string;
  onRose: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerBg: string;
  info: string;
  infoBg: string;
  shadow: string;
}

function build(mode: "light" | "dark"): Palette {
  const t = palette[mode];
  const b = palette.brand;
  return {
    bg: t.bg.page,
    surface: t.bg.surface,
    surfaceAlt: t.bg.surfaceAlt,
    input: t.bg.input,
    text: t.text.primary,
    muted: t.text.muted,
    border: t.border.default,
    borderStrong: t.border.strong,
    rose: b.rose,
    roseHover: b.roseHover,
    purple: b.purple,
    orange: b.orange,
    green: b.green,
    yellow: b.yellow,
    red: b.red,
    blue: b.blue,
    roseSoft: mode === "dark" ? "#2A121A" : "#FDECF2",
    overlay: t.bg.overlay,
    onRose: b.onSolid,
    success: t.status.success,
    successBg: t.status.successBg,
    warning: t.status.warning,
    warningBg: t.status.warningBg,
    danger: t.status.danger,
    dangerBg: t.status.dangerBg,
    info: t.status.info,
    infoBg: t.status.infoBg,
    shadow: t.shadow.card,
  };
}

/** Palettes (compat) */
export const LIGHT: Palette = build("light");
export const DARK: Palette = build("dark");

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

/** Dégradé marque: réservé logo/accents (pas les boutons). */
export const gradients = {
  brand: [palette.brand.purple, palette.brand.rose, palette.brand.orange] as const,
};
