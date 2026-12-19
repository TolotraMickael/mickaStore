import { create } from "zustand";
import {
  checkForUpdate,
  openUpdate,
  type UpdateManifest,
} from "@/lib/update";
import { useStoreSettingsStore } from "@/store/settings";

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
      if (!manifest) {
        set({ manifest: null, checking: false, checked: true, error: null });
        return null;
      }
      const settingsStore = useStoreSettingsStore.getState();
      const settings = settingsStore.initialized
        ? settingsStore.settings
        : await settingsStore.init().then(() => useStoreSettingsStore.getState().settings);
      const configuredCode = Number(settings.apkVersionCode || 0);
      const configuredUrl = settings.apkUrl?.trim();
      const useConfiguredRelease =
        Number.isFinite(configuredCode) &&
        configuredCode > 0 &&
        configuredCode >= manifest.versionCode &&
        Boolean(configuredUrl);
      const merged: UpdateManifest = {
        ...manifest,
        apkUrl: useConfiguredRelease ? configuredUrl! : manifest.apkUrl,
        versionName: useConfiguredRelease
          ? settings.apkVersionName?.replace(/^v/i, "") || manifest.versionName
          : manifest.versionName,
        versionCode: useConfiguredRelease ? configuredCode : manifest.versionCode,
        mandatory: manifest.mandatory || settings.forceUpdate,
      };
      set({ manifest: merged, checking: false, checked: true, error: null });
      return merged;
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
