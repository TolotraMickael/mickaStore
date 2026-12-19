import { create } from "zustand";
import {
  DEFAULT_STORE_SETTINGS,
  fetchStoreSettings,
  mergeStoreSettings,
  readLocalStoreSettings,
  writeLocalStoreSettings,
  type StoreSettings,
} from "@/lib/store-settings-api";

type SettingsState = {
  settings: StoreSettings;
  initialized: boolean;
  init: () => Promise<void>;
  refresh: () => Promise<void>;
  set: (settings: StoreSettings) => Promise<void>;
};

export const useStoreSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_STORE_SETTINGS,
  initialized: false,

  init: async () => {
    const cached = await readLocalStoreSettings();
    set({ settings: cached, initialized: true });
    const remote = await fetchStoreSettings().catch(() => null);
    if (remote) {
      await writeLocalStoreSettings(remote);
      set({ settings: remote });
    }
  },

  refresh: async () => {
    const remote = await fetchStoreSettings().catch(() => null);
    if (remote) {
      await writeLocalStoreSettings(remote);
      set({ settings: remote });
    }
  },

  set: async (settings) => {
    const merged = mergeStoreSettings(settings);
    await writeLocalStoreSettings(merged);
    set({ settings: merged });
  },
}));
