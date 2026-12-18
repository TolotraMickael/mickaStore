import { create } from "zustand";
import {
  checkForUpdate,
  openUpdate,
  type UpdateManifest,
} from "@/lib/update";

type UpdateState = {
  manifest: UpdateManifest | null;
  checking: boolean;
  checked: boolean;
  error: string | null;
  check: (options?: { force?: boolean }) => Promise<UpdateManifest | null>;
  dismiss: () => void;
  open: () => Promise<void>;
};

export const useUpdateStore = create<UpdateState>((set, get) => ({
  manifest: null,
  checking: false,
  checked: false,
  error: null,

  check: async (options) => {
    const { checking, checked } = get();
    if (checking) return get().manifest;
    if (checked && !options?.force) return get().manifest;

    set({ checking: true, error: null });
    try {
      const manifest = await checkForUpdate();
      set({ manifest, checking: false, checked: true, error: null });
      return manifest;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Vérification impossible.";
      set({ checking: false, checked: true, error: message });
      return null;
    }
  },

  dismiss: () => set({ manifest: null }),

  open: async () => {
    const manifest = get().manifest;
    if (!manifest) return;
    await openUpdate(manifest);
  },
}));
