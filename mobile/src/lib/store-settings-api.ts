import AsyncStorage from "@react-native-async-storage/async-storage";
import { doc, getDoc } from "firebase/firestore";
import { firebaseDb } from "@/lib/firebase";
import { ADMIN_SMS_PHONE, DELIVERY_HOURS, PAYMENT_OPERATORS } from "@/lib/constants";

export interface StorePaymentSetting {
  id: "mvola" | "orange" | "airtel";
  label: string;
  short: string;
  badgeClass: string;
  enabled: boolean;
  phone: string;
  holder: string;
}

export interface StoreSettings {
  payments: StorePaymentSetting[];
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

function hoursFromLabel(label: string): { openHour: string; closeHour: string } {
  const match = label.match(/(\d{1,2})h\s*[–-]\s*(\d{1,2})h/);
  if (!match) return { openHour: "08:00", closeHour: "22:00" };
  return {
    openHour: `${match[1].padStart(2, "0")}:00`,
    closeHour: `${match[2].padStart(2, "0")}:00`,
  };
}

const DEFAULT_HOURS = hoursFromLabel(DELIVERY_HOURS);

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  payments: [
    {
      id: "mvola",
      label: "MVola",
      short: "M",
      badgeClass: "border-[var(--payment-mvola-border)] bg-[var(--payment-mvola-bg)] text-[var(--payment-mvola)]",
      enabled: true,
      phone: ADMIN_SMS_PHONE,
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
  bannerEnabled: false,
  bannerText: "",
  maintenance: false,
  apkVersionName: "1.0.3",
  apkVersionCode: "4",
  apkUrl: "https://github.com/TolotraMickael/mickaStore/releases/download/v1.0.3/mickastore.apk",
  forceUpdate: false,
  whatsapp: ADMIN_SMS_PHONE,
  messenger: "m.me/mickastore.mg",
  ...DEFAULT_HOURS,
  outsideClosed: true,
};

function parseLegacyApkVersion(value?: string): {
  apkVersionName: string;
  apkVersionCode: string;
} {
  if (!value) {
    return {
      apkVersionName: DEFAULT_STORE_SETTINGS.apkVersionName,
      apkVersionCode: DEFAULT_STORE_SETTINGS.apkVersionCode,
    };
  }
  const match = value.match(/^(.*?)\s*\(versionCode:\s*([^)]+)\)\s*$/i);
  if (!match) return { apkVersionName: value, apkVersionCode: "" };
  return { apkVersionName: match[1].trim(), apkVersionCode: match[2].trim() };
}

export function mergeStoreSettings(value: Partial<StoreSettings> | null | undefined): StoreSettings {
  if (!value) return DEFAULT_STORE_SETTINGS;
  const legacy = parseLegacyApkVersion(value.apkVersion);
  return {
    ...DEFAULT_STORE_SETTINGS,
    ...value,
    apkVersionName: value.apkVersionName ?? legacy.apkVersionName,
    apkVersionCode: value.apkVersionCode ?? legacy.apkVersionCode,
    payments:
      Array.isArray(value.payments) && value.payments.length === DEFAULT_STORE_SETTINGS.payments.length
        ? DEFAULT_STORE_SETTINGS.payments.map((payment) => {
            const saved = value.payments?.find((item) => item.id === payment.id);
            return saved ? { ...payment, ...saved } : payment;
          })
        : DEFAULT_STORE_SETTINGS.payments,
  };
}

export async function readLocalStoreSettings(): Promise<StoreSettings> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return mergeStoreSettings(raw ? (JSON.parse(raw) as Partial<StoreSettings>) : null);
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}

export async function writeLocalStoreSettings(settings: StoreSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // cache optional
  }
}

export async function fetchStoreSettings(): Promise<StoreSettings | null> {
  if (!firebaseDb) return null;
  const snapshot = await getDoc(doc(firebaseDb, "settings", SETTINGS_DOC));
  if (!snapshot.exists()) return null;
  return mergeStoreSettings(snapshot.data() as Partial<StoreSettings>);
}

export function formatMgPhoneForWa(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("261")) return digits;
  if (digits.startsWith("0")) return `261${digits.slice(1)}`;
  return digits;
}

export function whatsappLinkFor(message: string, settings: StoreSettings): string {
  return `https://wa.me/${formatMgPhoneForWa(settings.whatsapp)}?text=${encodeURIComponent(message)}`;
}

export function isStoreOpenNow(settings: StoreSettings, now = new Date()): boolean {
  const [oh, om] = settings.openHour.split(":").map(Number);
  const [ch, cm] = settings.closeHour.split(":").map(Number);
  if ([oh, om, ch, cm].some((n) => Number.isNaN(n))) return true;
  const minutes = now.getHours() * 60 + now.getMinutes();
  const open = oh * 60 + om;
  const close = ch * 60 + cm;
  if (open === close) return true;
  if (close > open) return minutes >= open && minutes < close;
  return minutes >= open || minutes < close;
}

export function deliveryHoursLabel(settings: StoreSettings): string {
  return `${settings.openHour.replace(":", "h")}–${settings.closeHour.replace(":", "h")}`;
}

const OPERATOR_SETTING_ID: Record<string, StorePaymentSetting["id"]> = {
  yas: "mvola",
  airtel: "airtel",
  orange: "orange",
};

export function getPaymentOperators(settings: StoreSettings) {
  return PAYMENT_OPERATORS.map((op) => {
    const saved = settings.payments.find((p) => p.id === OPERATOR_SETTING_ID[op.id]);
    return {
      ...op,
      number: saved?.phone?.trim() || op.number,
      holder: saved?.holder?.trim() || op.holder,
      enabled: saved?.enabled ?? true,
    };
  });
}

export function getEnabledPaymentOperators(settings: StoreSettings) {
  return getPaymentOperators(settings).filter((op) => op.enabled);
}

export function findPaymentOperator(id: string | null | undefined, settings: StoreSettings) {
  return getPaymentOperators(settings).find((op) => op.id === id);
}
