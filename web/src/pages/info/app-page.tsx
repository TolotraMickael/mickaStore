import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  Download,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet,
} from "lucide-react";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useStoreSettings } from "@/hooks/use-store-settings";

interface UpdateManifest {
  versionName?: string;
  versionCode?: number;
  apkUrl?: string;
  notes?: string;
  publishedAt?: string;
}

const DEFAULT_APK_URL = "/app/mickastore.apk";
const MANIFEST_URL = "/app/latest.json";
const DOWNLOADED_CODE_KEY = "mickastore_apk_downloaded_version_code";

const FEATURES = [
  {
    icon: Smartphone,
    title: "Pensée pour le mobile",
    body: "Catalogue complet des 12 jeux et des cartes cadeaux, optimisé pour les connexions malgaches.",
  },
  {
    icon: Wallet,
    title: "Portefeuille intégré",
    body: "Rechargez votre solde une fois, puis payez vos commandes en quelques secondes.",
  },
  {
    icon: Bell,
    title: "Suivi en temps réel",
    body: "Notifications et suivi de commande accessibles depuis l'application.",
  },
  {
    icon: RefreshCw,
    title: "Mises à jour automatiques",
    body: "L'application vérifie les nouvelles versions et propose le téléchargement de l'APK.",
  },
];

export default function AppDownloadPage() {
  usePageMeta({
    title: "Application Android",
    description:
      "Téléchargez l'application Android MickaStore : recharges de jeux, cartes cadeaux, portefeuille et suivi de commande.",
    canonicalPath: "/application",
  });

  const settings = useStoreSettings();
  const [manifest, setManifest] = useState<UpdateManifest | null>(null);
  const [downloadedCode, setDownloadedCode] = useState<number | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DOWNLOADED_CODE_KEY);
      if (raw) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed > 0) setDownloadedCode(parsed);
      }
    } catch {
      /* localStorage indisponible */
    }
    let cancelled = false;
    void fetch(MANIFEST_URL, { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: UpdateManifest | null) => {
        if (!cancelled && data) setManifest(data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const configuredApkUrl = settings.apkUrl?.trim() || DEFAULT_APK_URL;
  const configuredCode = Number(settings.apkVersionCode || 0);
  const apkUrl = manifest?.apkUrl || configuredApkUrl;
  const manifestCode = manifest?.versionCode ?? (Number.isFinite(configuredCode) ? configuredCode : 0);
  const hasDownloadedBefore = downloadedCode != null && downloadedCode > 0;
  const isUpdateAvailable =
    hasDownloadedBefore && manifestCode > 0 && manifestCode > downloadedCode;
  const versionName = manifest?.versionName || settings.apkVersionName?.replace(/^v/i, "") || "";
  const version = versionName ? `Version ${versionName}` : "Dernière version";

  const handleDownload = () => {
    if (manifestCode > 0) {
      try {
        window.localStorage.setItem(DOWNLOADED_CODE_KEY, String(manifestCode));
        setDownloadedCode(manifestCode);
      } catch {
        /* ignore */
      }
    }
  };

  return (
    <div className="container-page max-w-4xl py-10">
      <div className="grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-instagram-rose/10 px-3 py-1 text-xs font-semibold text-instagram-rose">
            <Smartphone className="size-3.5" /> Android
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            MickaStore dans votre poche
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Installez l'application Android officielle pour acheter vos
            recharges de jeux, consulter votre portefeuille et suivre vos
            commandes, même en déplacement.
          </p>

          {manifest && isUpdateAvailable ? (
            <div className="mt-6 rounded-xl border border-instagram-rose/30 bg-instagram-rose/5 p-4">
              <p className="flex items-start gap-2 text-sm font-semibold text-instagram-rose">
                <Sparkles className="mt-0.5 size-4 shrink-0" />
                Mise à jour disponible (build {manifestCode})
                {downloadedCode ? ` - vous avez le build ${downloadedCode}` : ""}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Une nouvelle version est prête. Téléchargez l'APK ci‑dessous pour passer à la dernière version (vos données restent sur l’appareil).
              </p>
            </div>
          ) : manifest && hasDownloadedBefore ? (
            <div className="mt-6 rounded-xl border border-border bg-instagram-bgSecondary p-3 text-xs text-muted-foreground dark:bg-neutral-900">
              Vous êtes sur la dernière version connue ({version}
              {manifestCode ? ` · build ${manifestCode}` : ""}).
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <a
              href={apkUrl}
              download
              onClick={handleDownload}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-sm transition hover:opacity-90"
            >
              <Download className="size-4" />{" "}
              {isUpdateAvailable ? "Installer la mise à jour" : "Télécharger l'APK"}
            </a>
            <span className="text-xs text-muted-foreground">
              {version}
              {manifestCode > 0 ? ` · build ${manifestCode}` : ""}
            </span>
          </div>

          {manifest?.notes ? (
            <p className="mt-3 rounded-xl border border-border bg-instagram-bgSecondary p-3 text-xs text-muted-foreground dark:bg-neutral-900">
              <strong className="font-semibold text-foreground">
                Nouveautés :
              </strong>{" "}
              {manifest.notes}
            </p>
          ) : null}

          <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-instagram-rose" />
            APK signé par MickaStore. Android peut demander l'autorisation
            d'installer une application depuis votre navigateur : acceptez
            « Installer des applications inconnues » pour ce navigateur.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
            Installation
          </h2>
          <ol className="mt-3 space-y-3 text-sm">
            <li className="flex gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-instagram-rose/10 text-xs font-bold text-instagram-rose">
                1
              </span>
              Téléchargez le fichier APK.
            </li>
            <li className="flex gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-instagram-rose/10 text-xs font-bold text-instagram-rose">
                2
              </span>
              Ouvrez-le et autorisez l'installation.
            </li>
            <li className="flex gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-instagram-rose/10 text-xs font-bold text-instagram-rose">
                3
              </span>
              Connectez-vous avec votre compte MickaStore.
            </li>
          </ol>

          <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
            Les mises à jour se font par-dessus l'ancienne version : vos
            commandes et votre portefeuille sont conservés. Vous pouvez aussi
            utiliser le site sur{" "}
            <Link to="/" className="font-semibold text-instagram-rose">
              mickastore.mg
            </Link>
            .
          </p>
        </div>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-2">
        {FEATURES.map((feature) => (
          <div
            key={feature.title}
            className="rounded-2xl border border-border bg-card p-5"
          >
            <feature.icon className="size-5 text-instagram-rose" />
            <h2 className="mt-3 text-sm font-bold">{feature.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {feature.body}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
