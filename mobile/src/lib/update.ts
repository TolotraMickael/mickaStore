import * as Application from "expo-application";
import { Linking, Platform } from "react-native";

/**
 * Mise à jour APK « complète » : l'application interroge un manifeste JSON et
 * propose le téléchargement du nouvel APK signé avec la même clé.
 *
 * Le manifeste doit rester accessible sans authentification, par exemple
 * `https://micka-store.vercel.app/app/latest.json`.
 */
export interface UpdateManifest {
  versionName: string;
  versionCode: number;
  apkUrl: string;
  notes?: string;
  mandatory?: boolean;
  publishedAt?: string;
}

const MANIFEST_URL =
  process.env.EXPO_PUBLIC_UPDATE_MANIFEST_URL ??
  "https://micka-store.vercel.app/app/latest.json";

export const currentVersion = {
  name: Application.nativeApplicationVersion ?? "1.0.0",
  code: Number(Application.nativeBuildVersion ?? "0"),
};

async function fetchWithTimeout(url: string, ms = 6_000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal, cache: "no-store" });
  } finally {
    clearTimeout(timer);
  }
}

export async function checkForUpdate(): Promise<UpdateManifest | null> {
  if (Platform.OS !== "android") return null;
  try {
    const response = await fetchWithTimeout(
      `${MANIFEST_URL}?t=${Date.now()}`,
    );
    if (!response.ok) return null;
    const manifest = (await response.json()) as UpdateManifest;
    if (!manifest?.apkUrl || !manifest.versionCode) return null;
    return manifest.versionCode > currentVersion.code ? manifest : null;
  } catch (error) {
    console.warn("[update] vérification impossible", error);
    return null;
  }
}

export async function openUpdate(manifest: UpdateManifest): Promise<void> {
  // `apkUrl` peut être absolu ou relatif au manifeste (`/app/mickastore.apk`).
  let target = manifest.apkUrl;
  if (!/^https?:\/\//i.test(target)) {
    const origin = MANIFEST_URL.match(/^https?:\/\/[^/]+/)?.[0] ?? "";
    const directory = MANIFEST_URL.slice(0, MANIFEST_URL.lastIndexOf("/") + 1);
    target = target.startsWith("/") ? `${origin}${target}` : `${directory}${target}`;
  }
  await Linking.openURL(target);
}
