import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Loader2, LockKeyhole, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  PaymentDetailsForm,
  type PaymentFormValues,
} from "@/components/payment/payment-details-form";
import { useCreateOrder } from "@/hooks/use-orders";
import { usePageMeta } from "@/hooks/use-page-meta";
import { formatAr } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import { useUiStore } from "@/store/ui-store";

const PRESETS = [5_000, 10_000, 25_000, 50_000, 100_000];

export default function WalletTopupPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const openAuth = useUiStore((state) => state.openAuth);

  const [amount, setAmount] = useState(10_000);
  const [custom, setCustom] = useState("");
  const [values, setValues] = useState<PaymentFormValues>({
    operator: "yas",
    senderName: profile?.displayName ?? "",
    senderPhone: profile?.phone ?? "",
    transactionRef: "",
  });
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const createOrder = useCreateOrder();

  useEffect(() => {
    if (!profile) return;
    setValues((current) => ({
      ...current,
      senderName: current.senderName || profile.displayName || "",
      senderPhone: current.senderPhone || profile.phone || "",
    }));
  }, [profile]);

  usePageMeta({
    title: "Recharger mon portefeuille",
    description:
      "Créditez votre portefeuille MickaStore par mobile money pour payer plus vite.",
    canonicalPath: "/recharger",
  });

  if (!user) {
    return (
      <div className="container-page py-16 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-soft text-instagram-rose">
          <Wallet className="size-6" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold">Connexion requise</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          Connectez-vous pour recharger votre portefeuille MickaStore.
        </p>
        <Button className="mt-6" onClick={() => openAuth("login")}>
          {t("nav.login")}
        </Button>
      </div>
    );
  }

  const effectiveAmount = custom ? Number(custom) : amount;

  const submit = async () => {
    setError(null);
    const senderName = values.senderName.trim() || profile?.displayName || "";
    const senderPhone = values.senderPhone.trim() || profile?.phone || "";
    if (!Number.isFinite(effectiveAmount) || effectiveAmount < 1_000) {
      setError("Le montant minimum est de 1 000 Ar.");
      return;
    }
    if (!senderName || !senderPhone) {
      setError("Renseignez le nom et le téléphone de l'expéditeur.");
      return;
    }
    try {
      const order = await createOrder.mutateAsync({
        userId: user.uid,
        userEmail: user.email,
        userPhone: profile?.phone ?? values.senderPhone,
        type: "wallet_topup",
        items: [
          {
            gameId: "wallet",
            gameName: "Portefeuille MickaStore",
            productId: `wallet-${effectiveAmount}`,
            productName: `Recharge ${formatAr(effectiveAmount)}`,
            quantity: 1,
            priceAr: effectiveAmount,
            playerFields: {},
          },
        ],
        totalAr: effectiveAmount,
        operator: values.operator,
        senderName,
        senderPhone,
        transactionRef: values.transactionRef.trim(),
        proofFile,
      });
      navigate(`/commande/${order.id}`, { replace: true });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Impossible de créer la recharge.",
      );
    }
  };

  return (
    <div className="container-page max-w-3xl py-8">
      <Link
        to="/portefeuille"
        className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" /> Retour au portefeuille
      </Link>

      <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
        Recharger mon portefeuille
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Votre solde est crédité après vérification de la preuve par notre
        équipe (08h–22h).
      </p>

      <section className="mt-5 rounded-lg border border-border bg-card p-5 shadow-card">
        <h2 className="text-sm font-bold">Montant à recharger</h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PRESETS.map((preset) => {
            const active = !custom && amount === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setAmount(preset);
                  setCustom("");
                }}
                className={cn(
                  "rounded-lg border p-3 text-sm font-bold transition-all focus-ring",
                  active
                    ? "border-instagram-rose bg-brand-soft text-instagram-rose ring-2 ring-instagram-rose/20"
                    : "border-border bg-card hover:border-instagram-rose/40",
                )}
                aria-pressed={active}
              >
                {formatAr(preset)}
              </button>
            );
          })}
        </div>
        <label className="mt-3 block text-sm font-medium">
          Autre montant (Ar)
          <Input
            type="number"
            inputMode="numeric"
            min={1_000}
            step={500}
            value={custom}
            onChange={(event) => setCustom(event.target.value)}
            placeholder="Ex : 15000"
            className="mt-1"
          />
        </label>

        <p className="mt-3 flex items-center justify-between rounded-md bg-muted px-3 py-2 text-sm">
          <span className="text-muted-foreground">Montant</span>
          <span className="text-base font-extrabold text-instagram-rose">
            {formatAr(Number.isFinite(effectiveAmount) ? effectiveAmount : 0)}
          </span>
        </p>
      </section>

      <section className="mt-5 rounded-lg border border-border bg-card p-5 shadow-card">
        <PaymentDetailsForm
          values={values}
          onChange={setValues}
          proofFile={proofFile}
          onProofChange={setProofFile}
          disabled={createOrder.isPending}
        />
        {error ? (
          <p className="mt-3 rounded-md bg-destructive/10 p-3 text-xs font-medium text-destructive">
            {error}
          </p>
        ) : null}
        <Button
          className="mt-4 w-full"
          size="lg"
          disabled={createOrder.isPending}
          onClick={() => void submit()}
        >
          {createOrder.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : null}
          Recharger {formatAr(Number.isFinite(effectiveAmount) ? effectiveAmount : 0)}
        </Button>
        <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
          <LockKeyhole className="size-3.5" /> Vérification manuelle sécurisée.
        </p>
      </section>
    </div>
  );
}
