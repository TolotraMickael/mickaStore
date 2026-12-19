import { getAdminSettings, readLocalAdminSettings, type AdminSettings } from "@/lib/admin-settings-api";
import { mergeSettings as mergeAdminSettings } from "@/lib/admin-settings-merge";
import { isFirebaseConfigured } from "@/lib/firebase";

export type { AdminSettings };

let cached: AdminSettings = readLocalAdminSettings();
let inflight: Promise<AdminSettings> | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const l of listeners) l();
}

export function getStoreSettings(): AdminSettings {
  return cached;
}

export function subscribeStoreSettings(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setStoreSettings(settings: AdminSettings): void {
  cached = mergeAdminSettings(settings);
  notify();
}

export async function refreshStoreSettings(): Promise<AdminSettings> {
  if (inflight) return inflight;
  inflight = (async () => {
    // always start from local
    cached = mergeAdminSettings(readLocalAdminSettings());
    if (isFirebaseConfigured) {
      try {
        const remote = await getAdminSettings();
        if (remote) {
          cached = mergeAdminSettings(remote);
          if (typeof window !== "undefined") {
            window.localStorage.setItem("mickastore-admin-config", JSON.stringify(cached));
          }
        }
      } catch {
        // keep local/default
      }
    }
    notify();
    return cached;
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

export function formatMgPhoneForWa(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("261")) return digits;
  if (digits.startsWith("0")) return `261${digits.slice(1)}`;
  return digits;
}

export function isStoreOpenNow(settings: AdminSettings, now = new Date()): boolean {
  const [oh, om] = settings.openHour.split(":").map(Number);
  const [ch, cm] = settings.closeHour.split(":").map(Number);
  if ([oh, om, ch, cm].some((n) => Number.isNaN(n))) return true;
  const minutes = now.getHours() * 60 + now.getMinutes();
  const open = oh * 60 + om;
  const close = ch * 60 + cm;
  if (open === close) return true;
  if (close > open) return minutes >= open && minutes < close;
  return minutes >= open || minutes < close; // overnight
}

export function storeOpenLabel(settings: AdminSettings): string {
  const open = isStoreOpenNow(settings);
  if (open) return `Ouvert tous les jours de ${settings.openHour.replace(":", "h")} à ${settings.closeHour.replace(":", "h")}.`;
  return `Actuellement fermé · Horaires : ${settings.openHour.replace(":", "h")} – ${settings.closeHour.replace(":", "h")}.`;
}
