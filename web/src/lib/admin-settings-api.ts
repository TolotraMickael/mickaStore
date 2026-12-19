import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { requireDb } from "@/lib/firebase";

export interface AdminSettings {
  payments: Array<{
    id: "mvola" | "orange" | "airtel";
    label: string;
    short: string;
    badgeClass: string;
    enabled: boolean;
    phone: string;
    holder: string;
  }>;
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

export async function getAdminSettings(): Promise<AdminSettings | null> {
  const db = requireDb();
  const snapshot = await getDoc(doc(db, "settings", SETTINGS_DOC));
  if (!snapshot.exists()) return null;
  return snapshot.data() as AdminSettings;
}

export async function saveAdminSettings(settings: AdminSettings): Promise<void> {
  const db = requireDb();
  await setDoc(
    doc(db, "settings", SETTINGS_DOC),
    { ...settings, updatedAt: serverTimestamp() },
    { merge: true },
  );
}
