import { useSyncExternalStore } from "react";
import { getStoreSettings, subscribeStoreSettings } from "@/lib/store-settings";

export function useStoreSettings() {
  return useSyncExternalStore(subscribeStoreSettings, getStoreSettings, getStoreSettings);
}
