import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { requireDb, firebaseDb } from "@/lib/firebase";

export interface AdminPaymentSetting {
  id: "mvola" | "orange" | "airtel";
  label: string;
  short: string;
  badgeClass: string;
  enabled: boolean;
  phone: string;
  holder: string;
}

export interface AdminSettings {
  payments: AdminPaymentSetting[];
  bannerEnabled: boolean;
  bannerText: string;
  maintenance: boolean;
  apkVersion?: string;
  apkVersionName: string;
  apkVersionCode: string;
  apkUrl: string;
  forceUpdate: boolean;
  whatsapp: string;
  messenger: string;
  openHour: string;
  closeHour: string;
  outsideClosed: boolean;
}

const SETTINGS_DOC = "store";
const STORAGE_KEY = "mickastore-admin-config";

export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  payments: [
    {
      id: "mvola",
      label: "MVola",
      short: "M",
      badgeClass: "border-[var(--payment-mvola-border)] bg-[var(--payment-mvola-bg)] text-[var(--payment-mvola)]",
      enabled: true,
      phone: "034 80 970 30",
      holder: "Tolotra Michaël",
    },
    {
      id: "orange",
      label: "Orange Money",
      short: "O",
      badgeClass: "border-[var(--payment-orange-border)] bg-[var(--payment-orange-bg)] text-[var(--payment-orange)]",
      enabled: true,
      phone: "032 65 290 99",
      holder: "Tolotra Michaël",
    },
    {
      id: "airtel",
      label: "Airtel Money",
      short: "A",
      badgeClass: "border-[var(--payment-airtel-border)] bg-[var(--payment-airtel-bg)] text-[var(--payment-airtel)]",
      enabled: true,
      phone: "033 36 665 25",
      holder: "Miora Marinah",
    },
  ],
  bannerEnabled: true,
  bannerText: "⚡ Promo Week-end : -12% sur tous les packs Free Fire & MLBB !",
  maintenance: false,
  apkVersionName: "v1.0.3",
  apkVersionCode: "4",
  apkUrl:
    "https://github.com/TolotraMickael/mickaStore/releases/download/v1.0.3/mickastore.apk",
  forceUpdate: true,
  whatsapp: "+261 34 80 970 30",
  messenger: "m.me/mickastore.mg",
  openHour: "08:00",
  closeHour: "22:00",
  outsideClosed: true,
};

function parseLegacyApkVersion(value?: string): {
  apkVersionName: string;
  apkVersionCode: string;
} {
  if (!value) {
    return {
      apkVersionName: DEFAULT_ADMIN_SETTINGS.apkVersionName,
      apkVersionCode: DEFAULT_ADMIN_SETTINGS.apkVersionCode,
    };
  }
  const match = value.match(/^(.*?)\s*\(versionCode:\s*([^)]+)\)\s*$/i);
  if (!match) return { apkVersionName: value, apkVersionCode: "" };
  return { apkVersionName: match[1].trim(), apkVersionCode: match[2].trim() };
}

export function mergeAdminSettings(value: Partial<AdminSettings> | null | undefined): AdminSettings {
  if (!value) return DEFAULT_ADMIN_SETTINGS;
  const legacy = parseLegacyApkVersion(value.apkVersion);
  return {
    ...DEFAULT_ADMIN_SETTINGS,
    ...value,
    apkVersionName: value.apkVersionName ?? legacy.apkVersionName,
    apkVersionCode: value.apkVersionCode ?? legacy.apkVersionCode,
    payments:
      Array.isArray(value.payments) && value.payments.length === DEFAULT_ADMIN_SETTINGS.payments.length
        ? DEFAULT_ADMIN_SETTINGS.payments.map((payment) => {
            const saved = value.payments?.find((item) => item.id === payment.id);
            return saved ? { ...payment, ...saved } : payment;
          })
        : DEFAULT_ADMIN_SETTINGS.payments,
  };
}

export function readLocalAdminSettings(): AdminSettings {
  if (typeof window === "undefined") return DEFAULT_ADMIN_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return mergeAdminSettings(raw ? (JSON.parse(raw) as Partial<AdminSettings>) : null);
  } catch {
    return DEFAULT_ADMIN_SETTINGS;
  }
}

export function writeLocalAdminSettings(settings: AdminSettings): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export async function getAdminSettings(): Promise<AdminSettings | null> {
  if (!firebaseDb) return null;
  const snapshot = await getDoc(doc(firebaseDb, "settings", SETTINGS_DOC));
  if (!snapshot.exists()) return null;
  return mergeAdminSettings(snapshot.data() as Partial<AdminSettings>);
}

export async function saveAdminSettings(settings: AdminSettings): Promise<void> {
  const db = requireDb();
  await setDoc(
    doc(db, "settings", SETTINGS_DOC),
    { ...mergeAdminSettings(settings), updatedAt: serverTimestamp() },
    { merge: true },
  );
}

export function getAdminSettingsStorageKey() {
  return STORAGE_KEY;
}
