import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Plus,
  RefreshCcw,
  Send,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useWalletTransactions } from "@/hooks/use-orders";
import { usePageMeta } from "@/hooks/use-page-meta";
import { formatAr, formatDate } from "@/lib/format";
import {
  clearWalletPin,
  hasWalletPin,
  setWalletPin,
  verifyWalletPin,
} from "@/lib/wallet-lock";
import { useAuthStore } from "@/store/auth-store";
import { useUiStore } from "@/store/ui-store";
import type { WalletTransaction } from "@/types/catalog";

const TRANSACTION_ICON: Record<WalletTransaction["type"], typeof Plus> = {
  topup: ArrowDownLeft,
  order: ArrowUpRight,
  refund: RefreshCcw,
  transfer_in: ArrowDownLeft,
  transfer_out: Send,
};

const TRANSACTION_COLOR: Record<WalletTransaction["type"], string> = {
  topup: "text-instagram-green",
  order: "text-instagram-rose",
  refund: "text-instagram-blue",
  transfer_in: "text-instagram-green",
  transfer_out: "text-instagram-orange",
};

function TransactionRow({ transaction }: { transaction: WalletTransaction }) {
  const Icon = TRANSACTION_ICON[transaction.type];
  const positive = ["topup", "refund", "transfer_in"].includes(transaction.type);

  return (
    <li className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card">
      <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-muted">
        <Icon className={`size-4 ${TRANSACTION_COLOR[transaction.type]}`} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{transaction.label}</p>
        <p className="text-xs text-muted-foreground">{formatDate(transaction.createdAt)}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          Avant : {formatAr(transaction.balanceBeforeAr)} → Après : {formatAr(transaction.balanceAfterAr)}
        </p>
      </div>
      <p className={`shrink-0 text-sm font-extrabold ${positive ? "text-instagram-green" : "text-foreground"}`}>
        {positive ? "+" : "−"}
        {formatAr(Math.abs(transaction.amountAr))}
      </p>
    </li>
  );
}

export default function WalletPage() {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const openAuth = useUiStore((state) => state.openAuth);
  const transactions = useWalletTransactions(user?.uid);

  const [pinConfigured, setPinConfigured] = useState(hasWalletPin());
  const [unlocked, setUnlocked] = useState(() => !hasWalletPin());
  const [hideBalance, setHideBalance] = useState(false);

  const [pinInput, setPinInput] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [setupMode, setSetupMode] = useState<"none" | "set-pin">("none");

  usePageMeta({
    title: "Mon portefeuille",
    description:
      "Gérez votre solde MickaStore, rechargez et transférez en toute sécurité.",
    canonicalPath: "/portefeuille",
  });

  useEffect(() => {
    setPinConfigured(hasWalletPin());
    setUnlocked(!hasWalletPin());
  }, [user?.uid]);

  if (!user) {
    return (
      <div className="container-page py-16 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-soft text-instagram-rose">
          <Wallet className="size-6" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold">{t("wallet.title")}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          Connectez-vous pour consulter votre solde et votre historique.
        </p>
        <Button className="mt-6" onClick={() => openAuth("login")}>
          {t("nav.login")}
        </Button>
      </div>
    );
  }

  const lockRequired = pinConfigured;

  const handleUnlockPin = async () => {
    setPinError(null);
    setBusy(true);
    try {
      const ok = await verifyWalletPin(pinInput);
      if (ok) {
        setUnlocked(true);
        setPinInput("");
      } else {
        setPinError("Code PIN incorrect.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSetPin = async () => {
    setPinError(null);
    if (!/^\d{5}$/.test(pinInput)) {
      setPinError("Le code PIN doit contenir exactement 5 chiffres.");
      return;
    }
    if (pinInput !== pinConfirm) {
      setPinError("Les deux codes ne correspondent pas.");
      return;
    }
    setBusy(true);
    try {
      await setWalletPin(pinInput);
      setPinConfigured(true);
      setSetupMode("none");
      setPinInput("");
      setPinConfirm("");
      setUnlocked(true);
    } finally {
      setBusy(false);
    }
  };

  const removePin = () => {
    clearWalletPin();
    setPinConfigured(false);
    setUnlocked(true);
  };

  if (lockRequired && !unlocked) {
    return (
      <div className="container-page py-10">
        <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-6 shadow-card">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-soft text-instagram-rose">
            <Lock className="size-6" />
          </div>
          <h1 className="mt-4 text-center text-2xl font-extrabold">Portefeuille verrouillé</h1>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            Vérifiez votre identité pour accéder à votre portefeuille.
          </p>

          <div className="mt-6 space-y-4">
            <div className="space-y-3">
              <label className="block text-sm font-medium">
                Code PIN (5 chiffres)
                <Input
                  type="password"
                  inputMode="numeric"
                  maxLength={5}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 5))}
                  className="mt-1 text-center text-lg tracking-[0.4em]"
                  placeholder="•••••"
                />
              </label>
              <Button className="w-full" onClick={() => void handleUnlockPin()} disabled={busy || pinInput.length !== 5}>
                <KeyRound className="size-4" /> Déverrouiller avec le PIN
              </Button>
            </div>

            {pinError ? (
              <p className="rounded-md bg-destructive/10 p-3 text-xs font-medium text-destructive">{pinError}</p>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      {/* En-tête de section */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-[26px]">
            {t("wallet.title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Gérez votre solde, vos dépôts Mobile Money et vos transferts instantanés.
          </p>
        </div>

        {lockRequired ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => { setUnlocked(false); setPinInput(""); setPinError(null); }}
            className="w-fit"
          >
            <Lock className="size-3.5" />
            <span>Verrouiller le portefeuille</span>
          </Button>
        ) : null}
      </div>

      {/* Grille 2 colonnes de hauteur égale */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
        {/* =========================================================
            COLONNE GAUCHE : Carte virtuelle MICKASTORE PAY + Actions
           ========================================================= */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--wallet-frame-border)] bg-[var(--wallet-frame)] p-5 shadow-card lg:col-span-6">
          {/* Carte holographique */}
          <div className="relative overflow-hidden rounded-[14px] border border-[var(--border-default)] bg-[var(--wallet-card-via)] px-6 py-5 shadow-card-hover select-none">
            {/* Couches de dégradés holographiques */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className="absolute inset-0 bg-[linear-gradient(to_bottom_right,var(--wallet-card-from),var(--wallet-card-via),var(--wallet-card-to))]" />
              <div
                className="absolute -right-6 -top-10 h-64 w-72 rotate-[-18deg] rounded-full opacity-90 blur-2xl"
                style={{
                  background:
                    "radial-gradient(circle at 45% 40%, var(--wallet-card-glow-sunset) 0%, var(--wallet-card-glow-coral) 42%, transparent 72%)",
                }}
              />
              <div
                className="absolute -bottom-12 left-6 h-44 w-56 rounded-full opacity-75 blur-2xl"
                style={{
                  background:
                    "radial-gradient(circle, var(--wallet-card-glow-rose) 0%, var(--wallet-card-glow-rose-deep) 45%, transparent 75%)",
                }}
              />
              <div
                className="absolute -bottom-10 right-2 h-44 w-56 rounded-full opacity-85 blur-2xl"
                style={{
                  background:
                    "radial-gradient(circle, var(--wallet-card-glow-indigo) 0%, var(--wallet-card-glow-indigo-deep) 55%, transparent 80%)",
                }}
              />
              <div className="absolute inset-0 opacity-10 bg-[linear-gradient(115deg,var(--wallet-text)_0%,transparent_45%,var(--wallet-text)_100%)]" />
            </div>

            {/* Contenu de la carte */}
            <div className="relative z-10 flex flex-col justify-between gap-6">
              {/* Haut : Titre + Ondes NFC */}
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-bold tracking-[0.06em] text-[var(--wallet-text)] uppercase">
                  MICKASTORE PAY
                </span>

                <svg
                  className="h-5 w-5 text-[var(--wallet-text)] opacity-85"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M8.5 14.5a3.5 3.5 0 0 0 0-5" />
                  <path d="M11.5 16.5a6.5 6.5 0 0 0 0-9" />
                  <path d="M14.5 18.5a9.5 9.5 0 0 0 0-13" />
                  <path d="M17.5 20.5a12.5 12.5 0 0 0 0-17" />
                </svg>
              </div>

              {/* Milieu : Solde disponible + Œil + Puce EMV dorée */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-[var(--wallet-text-muted)] opacity-90">
                    Solde disponible
                  </p>
                  <div className="mt-1 flex items-center gap-2.5">
                    <span className="text-[26px] sm:text-[30px] font-extrabold leading-none tracking-tight text-[var(--wallet-text)]">
                      {hideBalance
                        ? "• • • • • • Ar"
                        : formatAr(profile?.balanceAr ?? 0)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setHideBalance(!hideBalance)}
                      aria-label={hideBalance ? "Afficher le solde" : "Masquer le solde"}
                      className="rounded-full p-1 text-[var(--wallet-text)] opacity-75 transition hover:opacity-100"
                    >
                      {hideBalance ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Puce EMV dorée gravée */}
                <div className="relative h-9 w-12 shrink-0 overflow-hidden rounded-[6px] border border-[var(--wallet-chip-mid)] bg-[linear-gradient(to_bottom_right,var(--wallet-chip-light),var(--wallet-chip-mid),var(--wallet-chip-dark))] shadow-[inset_0_1px_0_var(--wallet-chip-light)]">
                  <svg
                    viewBox="0 0 48 36"
                    className="h-full w-full stroke-[var(--wallet-chip-stroke)] opacity-70"
                    fill="none"
                    strokeWidth="1.2"
                    aria-hidden="true"
                  >
                    <rect x="15" y="9" width="18" height="18" rx="3" />
                    <line x1="0" y1="12" x2="15" y2="12" />
                    <line x1="0" y1="24" x2="15" y2="24" />
                    <line x1="33" y1="12" x2="48" y2="12" />
                    <line x1="33" y1="24" x2="48" y2="24" />
                    <line x1="24" y1="0" x2="24" y2="9" />
                    <line x1="24" y1="27" x2="24" y2="36" />
                  </svg>
                </div>
              </div>

              {/* Bas : Titulaire + Numéro de série + Badge VIP */}
              <div className="flex items-end justify-between gap-3 pt-1">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold tracking-wide text-[var(--wallet-text)] uppercase">
                    {(profile?.displayName || user.displayName || "Utilisateur MickaStore").toUpperCase()}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[var(--wallet-text-muted)] opacity-80">
                    MS-{(user.uid || "0000").slice(0, 4).toUpperCase()}-2026
                  </p>
                </div>

                <span className="inline-flex shrink-0 items-center rounded-full border border-[var(--wallet-vip-border)] bg-[var(--wallet-vip-bg)] px-3 py-1 text-[10px] font-bold tracking-wider text-[var(--wallet-vip-text)] uppercase">
                  VIP • CASHBACK 2%
                </span>
              </div>
            </div>
          </div>

          {/* Barre de 3 boutons d'action alignés */}
          <div className="mt-4 grid grid-cols-3 gap-3">
            <Button
              asChild
              className="h-11 rounded-[10px] border border-[var(--wallet-btn-primary-text)] bg-[var(--status-danger-bg)] px-3 text-xs font-bold text-[var(--wallet-btn-primary-text)] shadow-sm hover:opacity-90 sm:text-sm"
            >
              <Link to="/recharger">
                <Plus className="h-4 w-4" />
                <span>Recharger</span>
              </Link>
            </Button>

            <Button
              variant="outline"
              disabled
              title="Disponible prochainement"
              style={{ opacity: 0.35 }}
              className="h-11 rounded-[10px] border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 text-xs font-semibold text-[var(--admin-text-muted)] hover:bg-[var(--wallet-frame-muted)] hover:text-[var(--admin-text)] sm:text-sm"
            >
              <ArrowUpRight className="h-4 w-4 text-[var(--wallet-card-glow-coral)]" />
              <span>Transférer</span>
            </Button>

            <Button
              variant="outline"
              disabled
              title="Disponible prochainement"
              style={{ opacity: 0.35 }}
              className="h-11 rounded-[10px] border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 text-xs font-semibold text-[var(--admin-text-muted)] hover:bg-[var(--wallet-frame-muted)] hover:text-[var(--admin-text)] sm:text-sm"
            >
              <ArrowLeftRight className="h-4 w-4 text-[var(--wallet-text-soft)]" />
              <span>Convertir</span>
            </Button>
          </div>
        </div>

        {/* =========================================================
            COLONNE DROITE : Sécurité du portefeuille
           ========================================================= */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--wallet-frame-border)] bg-[var(--wallet-frame)] p-6 shadow-card lg:col-span-6">
          <div>
            <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]">
              <ShieldCheck className="h-5 w-5" />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base font-bold text-foreground">Sécurité du portefeuille</h2>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  pinConfigured
                    ? "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)]"
                    : "border-border bg-muted text-muted-foreground"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${pinConfigured ? "bg-[var(--status-success)]" : "bg-muted-foreground"}`} />
                {pinConfigured ? "PIN activé" : "PIN désactivé"}
              </span>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
              Accès protégé localement sur cet appareil par code PIN à 5 chiffres.
            </p>

            <div className="my-5 h-px w-full bg-border" />

            <p className="text-xs leading-relaxed text-muted-foreground">
              Le PIN protège l&apos;accès à cet écran. Vos transactions restent sécurisées par votre compte.
            </p>

            {setupMode === "set-pin" ? (
              <div className="mt-5 space-y-3">
                <Input
                  type="password"
                  inputMode="numeric"
                  maxLength={5}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 5))}
                  placeholder="Nouveau PIN (5 chiffres)"
                />
                <Input
                  type="password"
                  inputMode="numeric"
                  maxLength={5}
                  value={pinConfirm}
                  onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, "").slice(0, 5))}
                  placeholder="Confirmer le PIN"
                />
                {pinError ? <p className="text-xs font-medium text-destructive">{pinError}</p> : null}
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => void handleSetPin()} disabled={busy}>Enregistrer</Button>
                  <Button size="sm" variant="outline" onClick={() => { setSetupMode("none"); setPinInput(""); setPinConfirm(""); setPinError(null); }}>Annuler</Button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="mt-6 flex items-center gap-4">
            <Button
              size="sm"
              variant="outline"
              onClick={() => { setSetupMode("set-pin"); setPinError(null); setPinInput(""); setPinConfirm(""); }}
            >
              {pinConfigured ? "Modifier le PIN" : "Configurer le PIN"}
            </Button>

            {pinConfigured ? (
              <button
                type="button"
                onClick={removePin}
                className="px-2 py-2 text-xs font-medium text-muted-foreground transition hover:text-foreground"
              >
                Désactiver
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <section className="mt-8">
        <h2 className="text-base font-bold">{t("wallet.history")}</h2>

        {transactions.isLoading ? (
          <div className="mt-4 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-md" />
            ))}
          </div>
        ) : (transactions.data?.length ?? 0) === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-border bg-muted/30 px-6 py-10 text-center">
            <p className="text-sm font-semibold">{t("wallet.empty")}</p>
            <p className="mt-1 text-xs text-muted-foreground">Vos mouvements de solde apparaîtront ici.</p>
          </div>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {(transactions.data ?? []).map((tx) => (
              <TransactionRow key={tx.id} transaction={tx} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
