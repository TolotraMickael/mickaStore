import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Fingerprint,
  KeyRound,
  Lock,
  Plus,
  RefreshCcw,
  Send,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useWalletTransactions } from "@/hooks/use-orders";
import { usePageMeta } from "@/hooks/use-page-meta";
import { formatAr, formatDate } from "@/lib/format";
import {
  clearWalletBiometric,
  clearWalletPin,
  hasWalletBiometric,
  hasWalletPin,
  isBiometricAvailable,
  registerWalletBiometric,
  setWalletPin,
  verifyWalletBiometric,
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
    <li className="flex items-start gap-3 py-3">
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
  const [bioConfigured, setBioConfigured] = useState(hasWalletBiometric());
  const [bioAvailable, setBioAvailable] = useState(false);
  const [unlocked, setUnlocked] = useState(() => !hasWalletPin() && !hasWalletBiometric());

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
    void isBiometricAvailable().then(setBioAvailable);
  }, []);

  useEffect(() => {
    setPinConfigured(hasWalletPin());
    setBioConfigured(hasWalletBiometric());
    setUnlocked(!hasWalletPin() && !hasWalletBiometric());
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

  const lockRequired = pinConfigured || bioConfigured;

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

  const handleUnlockBio = async () => {
    setPinError(null);
    setBusy(true);
    try {
      const ok = await verifyWalletBiometric();
      if (ok) setUnlocked(true);
      else setPinError("Vérification biométrique échouée.");
    } catch {
      setPinError("Empreinte/Face ID indisponible ou annulée.");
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

  const handleRegisterBio = async () => {
    setPinError(null);
    setBusy(true);
    try {
      await registerWalletBiometric(user.email || user.uid);
      setBioConfigured(true);
    } catch (e) {
      setPinError(e instanceof Error ? e.message : "Impossible d'activer l'empreinte.");
    } finally {
      setBusy(false);
    }
  };

  const removePin = () => {
    clearWalletPin();
    setPinConfigured(false);
    if (!hasWalletBiometric()) setUnlocked(true);
  };

  const removeBio = () => {
    clearWalletBiometric();
    setBioConfigured(false);
    if (!hasWalletPin()) setUnlocked(true);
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
            {pinConfigured ? (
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
            ) : null}

            {bioConfigured ? (
              <Button variant="outline" className="w-full" onClick={() => void handleUnlockBio()} disabled={busy}>
                <Fingerprint className="size-4" /> Utiliser l'empreinte / Face ID
              </Button>
            ) : null}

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
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t("wallet.title")}</h1>
        {lockRequired ? (
          <Button variant="outline" size="sm" onClick={() => { setUnlocked(false); setPinInput(""); setPinError(null); }}>
            <Lock className="size-4" /> Verrouiller
          </Button>
        ) : null}
      </div>

      <section className="relative mt-5 overflow-hidden rounded-2xl bg-brand-gradient p-6 text-white shadow-card-hover">
        <div aria-hidden="true" className="absolute -right-8 -top-10 size-40 rounded-full bg-white/15 blur-2xl" />
        <p className="text-sm text-white/80">{t("wallet.balance")}</p>
        <p className="mt-1 text-3xl font-black tracking-tight">{formatAr(profile?.balanceAr ?? 0)}</p>
        <p className="mt-1 text-xs text-white/70">{profile?.displayName || user.displayName || user.email}</p>

        <div className="mt-5 flex flex-wrap gap-2">
          <Button className="bg-white text-instagram-rose hover:bg-white/90" asChild>
            <Link to="/recharger">
              <Plus className="size-4" /> {t("wallet.topup")}
            </Link>
          </Button>
          <Button
            variant="outline"
            className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            disabled
            title="Disponible prochainement"
          >
            <ArrowUpRight className="size-4" /> {t("wallet.transfer")}
          </Button>
        </div>
      </section>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <article className="rounded-lg border border-border bg-card p-5 shadow-card">
          <span className="grid size-10 place-items-center rounded-lg bg-brand-soft text-instagram-rose">
            <KeyRound className="size-5" />
          </span>
          <div className="mt-3 flex items-center gap-2">
            <h2 className="text-sm font-bold">{t("wallet.pin")}</h2>
            <Badge variant={pinConfigured ? "secondary" : "secondary"}>
              {pinConfigured ? "Activé" : "Non configuré"}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Protégez l'accès à votre portefeuille avec un code à 5 chiffres (local sur cet appareil).
          </p>

          {setupMode === "set-pin" ? (
            <div className="mt-4 space-y-3">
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
          ) : (
            <div className="mt-4 flex gap-2">
              <Button size="sm" variant={pinConfigured ? "outline" : "default"} onClick={() => { setSetupMode("set-pin"); setPinError(null); setPinInput(""); setPinConfirm(""); }}>
                {pinConfigured ? "Modifier le PIN" : "Configurer le PIN"}
              </Button>
              {pinConfigured ? <Button size="sm" variant="ghost" onClick={removePin}>Désactiver</Button> : null}
            </div>
          )}
        </article>

        <article className="rounded-lg border border-border bg-card p-5 shadow-card">
          <span className="grid size-10 place-items-center rounded-lg bg-brand-soft text-instagram-rose">
            <Fingerprint className="size-5" />
          </span>
          <div className="mt-3 flex items-center gap-2">
            <h2 className="text-sm font-bold">{t("wallet.fingerprint")}</h2>
            <Badge variant="secondary">
              {bioConfigured ? "Activé" : bioAvailable ? "Disponible" : "Non disponible"}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Déverrouillez votre portefeuille avec l'empreinte ou Face ID (si votre appareil le supporte).
          </p>
          {pinError && setupMode !== "set-pin" ? <p className="mt-3 text-xs font-medium text-destructive">{pinError}</p> : null}
          <div className="mt-4 flex gap-2">
            {bioConfigured ? (
              <Button size="sm" variant="ghost" onClick={removeBio}>Désactiver</Button>
            ) : (
              <Button size="sm" variant="outline" onClick={() => void handleRegisterBio()} disabled={busy || !bioAvailable}>
                Activer l'empreinte
              </Button>
            )}
          </div>
          {!bioAvailable ? (
            <p className="mt-2 text-[11px] text-muted-foreground">
              Nécessite un appareil compatible et une connexion sécurisée (HTTPS).
            </p>
          ) : null}
        </article>
      </div>

      <div className="mt-6 rounded-lg border border-border bg-card p-4 shadow-card">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-instagram-green/10 text-instagram-green">
            <ShieldCheck className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold">Sécurité</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Le PIN/empreinte protège l'accès à cet écran sur cet appareil. Les transactions restent protégées par votre compte MickaStore.
            </p>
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
