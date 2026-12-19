import { DEFAULT_ADMIN_SETTINGS, type AdminSettings } from "@/lib/admin-settings-api";

export function parseLegacyApkVersion(value?: string): {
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

export function mergeSettings(value: Partial<AdminSettings> | null): AdminSettings {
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
