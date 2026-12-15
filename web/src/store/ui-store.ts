import { create } from "zustand";

export type AuthMode = "login" | "register";

interface UiState {
  authDialogOpen: boolean;
  authMode: AuthMode;
  openAuth: (mode?: AuthMode) => void;
  closeAuth: () => void;
  setAuthMode: (mode: AuthMode) => void;
}

export const useUiStore = create<UiState>((set) => ({
  authDialogOpen: false,
  authMode: "login",
  openAuth: (mode = "login") => set({ authDialogOpen: true, authMode: mode }),
  closeAuth: () => set({ authDialogOpen: false }),
  setAuthMode: (authMode) => set({ authMode }),
}));
