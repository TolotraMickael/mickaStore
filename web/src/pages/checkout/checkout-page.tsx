import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Loader2, LockKeyhole, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PaymentDetailsForm,
  type PaymentFormValues,
} from "@/components/payment/payment-details-form";
import { useCreateOrder } from "@/hooks/use-orders";
import { useProducts, useGames, useGiftCards } from "@/hooks/use-catalog";
import { usePageMeta } from "@/hooks/use-page-meta";
import { useStoreSettings } from "@/hooks/use-store-settings";
import { getEnabledPaymentOperators, type OperatorId } from "@/lib/payment";
import { isStoreOpenNow } from "@/lib/store-settings";
import { ALL_GAMES, findGame } from "@/data/catalog";
import { formatAr } from "@/lib/format";
import { useAuthStore } from "@/store/auth-store";
import { useCartStore } from "@/store/cart-store";
import { useUiStore } from "@/store/ui-store";
import type { OrderItem } from "@/types/orders";

export default function CheckoutPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const openAuth = useUiStore((state) => state.openAuth);
  const settings = useStoreSettings();

  const lines = useCartStore((state) => state.lines);
  const clear = useCartStore((state) => state.clear);
  const products = useProducts();
  const games = useGames();
  const giftCards = useGiftCards();

  const enabledOperators = getEnabledPaymentOperators(settings);
  const [values, setValues] = useState<PaymentFormValues>({
    operator: (enabledOperators[0]?.id ?? "yas") as OperatorId,
    senderName: profile?.displayName ?? "",
    senderPhone: profile?.phone ?? "",
    transactionRef: "",
  });
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const createOrder = useCreateOrder();

  useEffect(() => {
    if (!enabledOperators.some((op) => op.id === values.operator) && enabledOperators[0]) {
      setValues((current) => ({ ...current, operator: enabledOperators[0].id }));
    }
  }, [enabledOperators, values.operator]);

  useEffect(() => {
    if (!profile) return;
    setValues((current) => ({
      ...current,
      senderName: current.senderName || profile.displayName || "",
      senderPhone: current.senderPhone || profile.phone || "",
    }));
  }, [profile]);

  usePageMeta({
    title: "Paiement de la commande",
    description: "Finalisez votre commande MickaStore par mobile money.",
    canonicalPath: "/commander",
  });

  const detailed = useMemo(() => {
    const catalog = [
      ...(games.data ?? []),
      ...(giftCards.data ?? []),
      ...ALL_GAMES,
    ];
    return lines
      .map((line) => {
        const product = (products.data ?? []).find(
          (item) => item.id === line.productId,
        );
        const game =
          catalog.find((item) => item.id === line.gameId) ??
          findGame(line.gameId);
        return product && game ? { line, product, game } : null;
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  }, [lines, products.data, games.data, giftCards.data]);

  const total = detailed.reduce(
    (sum, item) => sum + item.product.priceAr * item.line.quantity,
    0,
  );

  if (!user) {
    return (
      <div className="container-page py-16 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-soft text-instagram-rose">
          <LockKeyhole className="size-6" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold">Connexion requise</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          Connectez-vous pour finaliser votre commande et suivre son statut.
        </p>
        <Button className="mt-6" onClick={() => openAuth("login")}>
          {t("nav.login")}
        </Button>
      </div>
    );
  }

  if (detailed.length === 0) {
    return (
      <div className="container-page py-16 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
          <ShoppingBag className="size-6" />
        </span>
        <h1 className="mt-4 text-xl font-extrabold">Votre panier est vide</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ajoutez un jeu ou une carte cadeau avant de payer.
        </p>
        <Button className="mt-5" asChild>
          <Link to="/">{t("home.heroCta")}</Link>
        </Button>
      </div>
    );
  }

  const submit = async () => {
    setError(null);
    if (settings.maintenance || (settings.outsideClosed && !isStoreOpenNow(settings))) {
      setError("La boutique est momentanément fermée aux nouvelles commandes. Revenez plus tard ou contactez le support.");
      return;
    }
    if (!enabledOperators.some((op) => op.id === values.operator)) {
      setError("Choisissez un opérateur de paiement disponible.");
      return;
    }
    const senderName = values.senderName.trim() || profile?.displayName || "";
    const senderPhone = values.senderPhone.trim() || profile?.phone || "";
    if (!senderName || !senderPhone) {
      setError("Renseignez le nom et le téléphone de l'expéditeur.");
      return;
    }

    const items: OrderItem[] = detailed.map(({ line, product, game }) => ({
      gameId: game.id,
      gameName: game.name,
      productId: product.id,
      productName: product.name,
      quantity: line.quantity,
      priceAr: product.priceAr,
      playerFields: line.fields ?? {},
    }));

    try {
      const order = await createOrder.mutateAsync({
        userId: user.uid,
        userEmail: user.email,
        userPhone: profile?.phone ?? values.senderPhone,
        type: "order",
        items,
        totalAr: total,
        operator: values.operator,
        senderName,
        senderPhone,
        transactionRef: values.transactionRef.trim(),
        proofFile,
      });
      clear();
      navigate(`/commande/${order.id}`, { replace: true });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Impossible de créer la commande.",
      );
    }
  };

  return (
    <div className="container-page py-8">
      <Link
        to="/panier"
        className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" /> Retour au panier
      </Link>

      <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
        Finaliser la commande
      </h1>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-lg border border-border bg-card p-5 shadow-card">
          <PaymentDetailsForm
            values={values}
            onChange={setValues}
            proofFile={proofFile}
            onProofChange={setProofFile}
            disabled={createOrder.isPending}
          />

          {error ? (
            <p className="mt-4 rounded-md bg-destructive/10 p-3 text-xs font-medium text-destructive">
              {error}
            </p>
          ) : null}

          <Button
            className="mt-5 w-full"
            size="lg"
            disabled={createOrder.isPending || settings.maintenance || (settings.outsideClosed && !isStoreOpenNow(settings))}
            onClick={() => void submit()}
          >
            {createOrder.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : null}
            Payer {formatAr(total)}
          </Button>
        </section>

        <aside className="h-fit rounded-lg border border-border bg-card p-5 shadow-card lg:sticky lg:top-20">
          <h2 className="text-base font-bold">Votre commande</h2>
          <ul className="mt-3 divide-y divide-border">
            {detailed.map(({ line, product, game }) => (
              <li key={line.productId} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {product.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {game.name} × {line.quantity}
                    </p>
                    {Object.entries(line.fields ?? {}).map(([key, value]) =>
                      value ? (
                        <p key={key} className="text-[11px] text-muted-foreground">
                          {key} : <span className="font-mono">{value}</span>
                        </p>
                      ) : null,
                    )}
                  </div>
                  <p className="shrink-0 text-sm font-bold">
                    {formatAr(product.priceAr * line.quantity)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between border-t border-border pt-3 text-base">
            <span className="font-semibold">Total</span>
            <span className="font-extrabold text-instagram-rose">
              {formatAr(total)}
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
