import { useEffect, useState, type ReactNode } from "react";
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Headphones,
  Megaphone,
  MessageCircle,
  Smartphone,
  Wallet,
} from "lucide-react";
import {
  AdminField,
  AdminNotice,
  AdminSaveButton,
  AdminToggle,
} from "@/components/admin/admin-ui";
import {
  DEFAULT_ADMIN_SETTINGS,
  type AdminSettings,
  getAdminSettings,
  getAdminSettingsStorageKey,
  readLocalAdminSettings,
  saveAdminSettings,
  writeLocalAdminSettings,
} from "@/lib/admin-settings-api";
import { isFirebaseConfigured } from "@/lib/firebase";
import { setStoreSettings } from "@/lib/store-settings";
import { mergeSettings } from "@/lib/admin-settings-merge";
import { usePageMeta } from "@/hooks/use-page-meta";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";

type PaymentSetting = AdminSettings["payments"][number];
type Settings = AdminSettings;

const STORAGE_KEY = getAdminSettingsStorageKey();
const DEFAULT_SETTINGS = DEFAULT_ADMIN_SETTINGS;

function readSettings(): Settings {
  return readLocalAdminSettings();
}

function SettingCard({
  icon,
  title,
  subtitle,
  children,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] shadow-[var(--shadow-admin-panel)]">
      <div className="flex items-start gap-3 border-b border-[var(--admin-border)] px-5 py-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[var(--status-danger-bg)] text-[var(--brand-rose)]">
          {icon}
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-bold tracking-tight text-[var(--admin-text)]">{title}</h2>
          <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">{subtitle}</p>
        </div>
      </div>
      <div className="space-y-3 p-5">{children}</div>
    </div>
  );
}

function MessengerIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0" fill="none">
      <defs>
        <linearGradient id="messenger-grad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="var(--brand-blue)" />
          <stop offset="100%" stopColor="var(--brand-purple)" />
        </linearGradient>
      </defs>
      <path
        fill="url(#messenger-grad)"
        d="M12 2C6.477 2 2 6.145 2 11.259c0 2.913 1.454 5.512 3.726 7.21V22l3.405-1.869c.93.257 1.916.396 2.869.396 5.523 0 10-4.145 10-9.268C22 6.145 17.523 2 12 2Zm.994 12.478-2.546-2.716-4.968 2.716 5.463-5.8 2.607 2.715 4.907-2.715-5.463 5.8Z"
      />
    </svg>
  );
}

export default function AdminConfigPage() {
  usePageMeta({
    title: "Administration - Configuration",
    description:
      "Paiements Mobile Money, annonces, application Android et support client.",
    canonicalPath: "/admin/configuration",
    noindex: true,
  });

  const profile = useAuthStore((state) => state.profile);
  const isAdmin = profile?.role === "admin";
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [savedSnapshot, setSavedSnapshot] = useState(
    JSON.stringify(DEFAULT_SETTINGS),
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedApk, setCopiedApk] = useState(false);
  const isDirty = JSON.stringify(settings) !== savedSnapshot;

  useEffect(() => {
    const stored = readSettings();
    setSettings(stored);
    setSavedSnapshot(JSON.stringify(stored));
    setStoreSettings(stored);

    let cancelled = false;
    const applyManifest = async (current: Settings) => {
      if (window.localStorage.getItem(STORAGE_KEY)) {
        setSavedSnapshot(JSON.stringify(current));
        return;
      }
      try {
        const response = await fetch("/app/latest.json");
        if (!response.ok || cancelled) return;
        const manifest = (await response.json()) as {
          versionName?: string;
          versionCode?: number;
          apkUrl?: string;
        };
        if (cancelled) return;
        const next = {
          ...current,
          apkVersionName: manifest.versionName
            ? `v${manifest.versionName}`
            : current.apkVersionName,
          apkVersionCode:
            manifest.versionCode !== undefined
              ? String(manifest.versionCode)
              : current.apkVersionCode,
          apkUrl: manifest.apkUrl ?? current.apkUrl,
        };
        setSettings(next);
        setSavedSnapshot(JSON.stringify(next));
        setStoreSettings(next);
      } catch {
        // Le manifeste reste facultatif.
      }
    };

    if (isFirebaseConfigured && isAdmin) {
      void getAdminSettings()
        .then((remote) => {
          if (cancelled) return;
          if (remote) {
            const merged = mergeSettings(remote);
            setSettings(merged);
            setSavedSnapshot(JSON.stringify(merged));
            writeLocalAdminSettings(merged);
            setStoreSettings(merged);
            return;
          }
          void applyManifest(stored);
        })
        .catch(() => {
          if (!cancelled) void applyManifest(stored);
        });
    } else {
      void applyManifest(stored);
    }

    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  if (!isAdmin) {
    return (
      <AdminNotice
        title="Accès refusé"
        message="Cette page est réservée aux comptes administrateurs."
      />
    );
  }

  const patch = (values: Partial<Settings>) =>
    setSettings((current) => ({ ...current, ...values }));

  const updatePayment = (id: PaymentSetting["id"], values: Partial<PaymentSetting>) =>
    setSettings((current) => ({
      ...current,
      payments: current.payments.map((payment) =>
        payment.id === id ? { ...payment, ...values } : payment,
      ),
    }));

  const save = async () => {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      writeLocalAdminSettings(settings);
      if (isFirebaseConfigured && isAdmin) {
        await saveAdminSettings(settings);
        setNotice("Configuration enregistrée.");
      } else {
        setNotice("Configuration enregistrée sur cet appareil.");
      }
      setSavedSnapshot(JSON.stringify(settings));
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Impossible d'enregistrer la configuration.",
      );
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => {
    const stored = readSettings();
    setSettings(stored);
    setSavedSnapshot(JSON.stringify(stored));
    setStoreSettings(stored);
    setNotice(null);
    setError(null);
  };

  const copyApkUrl = async () => {
    try {
      await navigator.clipboard.writeText(settings.apkUrl);
      setCopiedApk(true);
      window.setTimeout(() => setCopiedApk(false), 1400);
    } catch {
      setError("Impossible de copier le lien APK.");
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--admin-text)] sm:text-2xl">
            Configuration de la boutique
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--admin-text-muted)]">
            Gérez les moyens de paiement Mobile Money, les annonces, le support
            et l'application Android.
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <button
            type="button"
            onClick={cancel}
            disabled={!isDirty || saving}
            className="h-10 flex-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 text-sm font-semibold text-[var(--admin-text-muted)] transition-colors hover:text-[var(--admin-text)] disabled:pointer-events-none disabled:opacity-50 sm:flex-none"
          >
            Annuler
          </button>
          <AdminSaveButton
            label="Enregistrer"
            loading={saving}
            disabled={!isDirty}
            onClick={() => void save()}
            className="flex-1 sm:flex-none"
          />
        </div>
      </header>

      {notice ? (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          <Check className="size-4 shrink-0" /> {notice}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      ) : null}

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <div className="space-y-5">
          <SettingCard
            icon={<Wallet className="size-4" />}
            title="Paiements Mobile Money"
            subtitle="Numéros de réception pour les recharges client"
          >
            {settings.payments.map((payment) => {
              const accent =
                payment.id === "mvola"
                  ? "var(--payment-mvola)"
                  : payment.id === "orange"
                    ? "var(--payment-orange)"
                    : "var(--payment-airtel)";
              return (
                <div
                  key={payment.id}
                  className="flex flex-col gap-4 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] p-4 xl:flex-row xl:items-center"
                  style={{ borderLeftWidth: 4, borderLeftColor: accent }}
                >
                  <div className="flex items-center gap-3 xl:w-[168px] xl:shrink-0">
                    <span
                      className={cn(
                        "grid size-10 shrink-0 place-items-center rounded-lg border text-sm font-extrabold",
                        payment.badgeClass,
                      )}
                    >
                      {payment.short}
                    </span>
                    <p className="text-sm font-bold text-[var(--admin-text)]">{payment.label}</p>
                  </div>

                  <div className="grid min-w-0 flex-1 gap-4 sm:grid-cols-2">
                    <label className="block min-w-0">
                      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--admin-text-muted)]">
                        Numéro
                      </span>
                      <input
                        aria-label={`Numéro de réception ${payment.label}`}
                        className="h-10 w-full rounded-lg border border-[var(--admin-border)] bg-[var(--admin-input)] px-3 text-sm text-[var(--admin-text)] outline-none transition-colors placeholder:text-[var(--admin-text-faint)] focus:border-[var(--brand-rose)] focus:ring-2 focus:ring-[var(--brand-rose)]/20"
                        value={payment.phone}
                        onChange={(event) =>
                          updatePayment(payment.id, { phone: event.target.value })
                        }
                      />
                    </label>
                    <label className="block min-w-0">
                      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--admin-text-muted)]">
                        Titulaire
                      </span>
                      <input
                        aria-label={`Titulaire ${payment.label}`}
                        className="h-10 w-full rounded-lg border border-[var(--admin-border)] bg-[var(--admin-input)] px-3 text-sm font-medium uppercase tracking-wide text-[var(--admin-text)] outline-none transition-colors placeholder:text-[var(--admin-text-faint)] focus:border-[var(--brand-rose)] focus:ring-2 focus:ring-[var(--brand-rose)]/20"
                        value={payment.holder}
                        onChange={(event) =>
                          updatePayment(payment.id, { holder: event.target.value })
                        }
                      />
                    </label>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-t border-[var(--admin-border)] pt-3 xl:w-[96px] xl:shrink-0 xl:flex-col xl:items-end xl:justify-center xl:border-t-0 xl:pt-0">
                    <AdminToggle
                      checked={payment.enabled}
                      onChange={(enabled) => updatePayment(payment.id, { enabled })}
                    />
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold",
                        payment.enabled
                          ? "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]"
                          : "border-[var(--admin-border-strong)] bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]",
                      )}
                    >
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          payment.enabled ? "bg-[var(--status-success)]" : "bg-[var(--admin-border-strong)]",
                        )}
                      />
                      {payment.enabled ? "Actif" : "Inactif"}
                    </span>
                  </div>
                </div>
              );
            })}
          </SettingCard>

          <SettingCard
            icon={<Megaphone className="size-4" />}
            title="Bannière d'annonce & Maintenance"
            subtitle="Promotions et disponibilité de la boutique"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[var(--admin-text-secondary)]">
                  Afficher la bannière promotionnelle
                </p>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  Visible sur l'accueil et le catalogue client
                </p>
              </div>
              <AdminToggle
                checked={settings.bannerEnabled}
                onChange={(bannerEnabled) => patch({ bannerEnabled })}
                label="Bannière promotionnelle"
              />
            </div>
            <AdminField label="Texte de la bannière">
              <input
                className="admin-input"
                value={settings.bannerText}
                onChange={(event) => patch({ bannerText: event.target.value })}
              />
            </AdminField>
            <div className="flex items-center justify-between gap-3 border-t border-[var(--admin-border)] pt-4">
              <div>
                <p className="text-xs font-semibold text-[var(--admin-text-secondary)]">
                  Mode Maintenance
                </p>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  Suspend les nouvelles commandes
                </p>
              </div>
              <AdminToggle
                checked={settings.maintenance}
                onChange={(maintenance) => patch({ maintenance })}
                label="Mode Maintenance"
              />
            </div>
            <div
              className={cn(
                "rounded-lg border px-3 py-2 text-xs",
                settings.maintenance
                  ? "border-red-500/25 bg-red-500/10 text-red-300"
                  : "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
              )}
            >
              {settings.maintenance
                ? "⚠ Boutique en mode maintenance"
                : "✓ Boutique en ligne"}
            </div>
          </SettingCard>
        </div>

        <div className="space-y-5">
          <SettingCard
            icon={<Smartphone className="size-4" />}
            title="Application Android (APK)"
            subtitle="Mises à jour et distribution de l'application mobile"
          >
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block min-w-0">
                <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--admin-text-muted)]">
                  Version actuelle (latest.json)
                </span>
                <input
                  aria-label="Version actuelle"
                  className="h-10 w-full rounded-lg border border-[var(--admin-border)] bg-[var(--admin-input)] px-3 font-mono text-sm text-[var(--admin-text)] outline-none transition-colors placeholder:text-[var(--admin-text-faint)] focus:border-[var(--brand-rose)] focus:ring-2 focus:ring-[var(--brand-rose)]/20"
                  value={settings.apkVersionName}
                  onChange={(event) => patch({ apkVersionName: event.target.value })}
                  placeholder="v1.0.1"
                />
              </label>
              <label className="block min-w-0">
                <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--admin-text-muted)]">
                  Version code
                </span>
                <input
                  aria-label="Version code"
                  className="h-10 w-full rounded-lg border border-[var(--admin-border)] bg-[var(--admin-input)] px-3 font-mono text-sm text-[var(--admin-text)] outline-none transition-colors placeholder:text-[var(--admin-text-faint)] focus:border-[var(--brand-rose)] focus:ring-2 focus:ring-[var(--brand-rose)]/20"
                  value={settings.apkVersionCode}
                  onChange={(event) => patch({ apkVersionCode: event.target.value })}
                  placeholder="2"
                  inputMode="numeric"
                />
              </label>
            </div>

            <label className="block min-w-0">
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--admin-text-muted)]">
                Lien direct APK GitHub / CDN
              </span>
              <div className="flex flex-col gap-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-input)] p-1.5 sm:flex-row sm:items-center">
                <input
                  aria-label="Lien direct APK"
                  className="h-9 min-w-0 flex-1 rounded-md bg-transparent px-2 font-mono text-[12px] text-[var(--admin-text-secondary)] outline-none placeholder:text-[var(--admin-text-faint)]"
                  value={settings.apkUrl}
                  onChange={(event) => patch({ apkUrl: event.target.value })}
                  placeholder="https://..."
                />
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void copyApkUrl()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--admin-border-strong)] bg-[var(--admin-surface-muted)] px-2.5 text-[11px] font-semibold text-[var(--admin-text-secondary)] transition-colors hover:border-[var(--brand-rose)]/30 hover:text-[var(--admin-text)]"
                  >
                    {copiedApk ? (
                      <Check className="size-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                    {copiedApk ? "Copié" : "Copier"}
                  </button>
                  <a
                    href={settings.apkUrl || "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--admin-border-strong)] bg-[var(--admin-surface-muted)] px-2.5 text-[11px] font-semibold text-[var(--admin-text-secondary)] transition-colors hover:border-[var(--brand-rose)]/30 hover:text-[var(--admin-text)]"
                  >
                    <ExternalLink className="size-3.5" />
                    Tester
                  </a>
                </div>
              </div>
            </label>

            <div className="flex flex-col gap-4 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-muted)] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--admin-text)]">
                  Forcer la notification de mise à jour
                </p>
                <p className="mt-1 text-[11px] text-[var(--admin-text-muted)]">
                  Bloque l'usage de l'application si la version est ancienne
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <AdminToggle
                  checked={settings.forceUpdate}
                  onChange={(forceUpdate) => patch({ forceUpdate })}
                />
                <span className="text-sm font-medium text-[var(--admin-text-secondary)]">
                  Forcer la mise à jour
                </span>
              </div>
            </div>
          </SettingCard>

          <SettingCard
            icon={<Headphones className="size-4" />}
            title="Support Client & Horaires"
            subtitle="Canaux de communication et disponibilité de l'équipe"
          >
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block min-w-0">
                <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--admin-text-muted)]">
                  Numéro WhatsApp Support
                </span>
                <div className="relative">
                  <MessageCircle className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--brand-whatsapp)]" />
                  <input
                    aria-label="Numéro WhatsApp Support"
                    className="h-10 w-full rounded-lg border border-[var(--admin-border)] bg-[var(--admin-input)] pl-9 pr-3 text-sm text-[var(--admin-text)] outline-none transition-colors placeholder:text-[var(--admin-text-faint)] focus:border-[var(--brand-rose)] focus:ring-2 focus:ring-[var(--brand-rose)]/20"
                    value={settings.whatsapp}
                    onChange={(event) => patch({ whatsapp: event.target.value })}
                  />
                </div>
              </label>

              <label className="block min-w-0">
                <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--admin-text-muted)]">
                  Page Facebook / Messenger
                </span>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                    <MessengerIcon />
                  </span>
                  <input
                    aria-label="Page Facebook / Messenger"
                    className="h-10 w-full rounded-lg border border-[var(--admin-border)] bg-[var(--admin-input)] pl-9 pr-3 text-sm text-[var(--admin-text)] outline-none transition-colors placeholder:text-[var(--admin-text-faint)] focus:border-[var(--brand-rose)] focus:ring-2 focus:ring-[var(--brand-rose)]/20"
                    value={settings.messenger}
                    onChange={(event) => patch({ messenger: event.target.value })}
                  />
                </div>
              </label>

              <label className="block min-w-0">
                <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--admin-text-muted)]">
                  Heure d'ouverture
                </span>
                <div className="relative">
                  <input
                    aria-label="Heure d'ouverture"
                    className="h-10 w-full rounded-lg border border-[var(--admin-border)] bg-[var(--admin-input)] px-3 pr-9 text-sm text-[var(--admin-text)] outline-none transition-colors [color-scheme:dark] focus:border-[var(--brand-rose)] focus:ring-2 focus:ring-[var(--brand-rose)]/20"
                    type="time"
                    value={settings.openHour}
                    onChange={(event) => patch({ openHour: event.target.value })}
                  />
                  <Clock className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[var(--admin-text-muted)]" />
                </div>
              </label>

              <label className="block min-w-0">
                <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--admin-text-muted)]">
                  Heure de fermeture
                </span>
                <div className="relative">
                  <input
                    aria-label="Heure de fermeture"
                    className="h-10 w-full rounded-lg border border-[var(--admin-border)] bg-[var(--admin-input)] px-3 pr-9 text-sm text-[var(--admin-text)] outline-none transition-colors [color-scheme:dark] focus:border-[var(--brand-rose)] focus:ring-2 focus:ring-[var(--brand-rose)]/20"
                    type="time"
                    value={settings.closeHour}
                    onChange={(event) => patch({ closeHour: event.target.value })}
                  />
                  <Clock className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[var(--admin-text-muted)]" />
                </div>
              </label>
            </div>

            <div className="border-t border-[var(--admin-border)] pt-4">
              <label className="inline-flex items-center gap-3 cursor-pointer">
                <AdminToggle
                  checked={settings.outsideClosed}
                  onChange={(outsideClosed) => patch({ outsideClosed })}
                />
                <span className="text-sm text-[var(--admin-text-secondary)]">
                  Afficher « Actuellement fermé » en dehors de ces heures
                </span>
              </label>
            </div>
          </SettingCard>
        </div>
      </div>
    </div>
  );
}
