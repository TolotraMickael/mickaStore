import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ImageIcon,
  Loader2,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  PaymentDetailsForm,
  type PaymentFormValues,
} from "@/components/payment/payment-details-form";
import { OrderStatusBadge, OrderTimeline } from "@/components/orders/order-status";
import { ProofPreview } from "@/components/orders/proof-preview";
import { useAttachProof, useOrder } from "@/hooks/use-orders";
import { usePageMeta } from "@/hooks/use-page-meta";
import { formatAr, formatDate } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";
import { useAuthStore } from "@/store/auth-store";

export default function OrderDetailPage() {
  const { id = "" } = useParams();
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const orderQuery = useOrder(id, 15_000);
  const attach = useAttachProof();

  const order = orderQuery.data ?? null;
  const isOwner = Boolean(order && user && order.userId === user.uid);

  const [values, setValues] = useState<PaymentFormValues>({
    operator: "yas",
    senderName: "",
    senderPhone: "",
    transactionRef: "",
  });
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!order) return;
    setValues((current) => ({
      operator: (order.operator || current.operator) as PaymentFormValues["operator"],
      senderName: current.senderName || order.senderName,
      senderPhone: current.senderPhone || order.senderPhone,
      transactionRef: current.transactionRef || order.transactionRef,
    }));
  }, [order]);

  usePageMeta({
    title: order ? `Commande ${order.reference}` : "Commande",
    description: "Détail et suivi de votre commande MickaStore.",
    ...(order ? { canonicalPath: `/commande/${order.id}` } : {}),
  });

  if (orderQuery.isLoading) {
    return (
      <div className="container-page space-y-4 py-8">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-extrabold">Commande introuvable</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          Le numéro est incorrect ou la commande n'est plus accessible.
        </p>
        <Button className="mt-6" asChild>
          <Link to="/commandes">
            <ArrowLeft className="size-4" /> Mes commandes
          </Link>
        </Button>
      </div>
    );
  }

  const canComplete =
    isOwner && (order.status === "pending" || order.status === "processing");
  const message = [
    `Bonjour MickaStore, à propos de la commande ${order.reference} :`,
    ...order.items.map(
      (item) => `• ${item.gameName} - ${item.productName} × ${item.quantity}`,
    ),
    `Total : ${formatAr(order.totalAr)}`,
  ].join("\n");

  const submitProof = async () => {
    setError(null);
    try {
      await attach.mutateAsync({
        order,
        values: {
          operator: values.operator,
          senderName: values.senderName.trim(),
          senderPhone: values.senderPhone.trim(),
          transactionRef: values.transactionRef.trim(),
          proofFile,
        },
      });
      setCompleted(true);
      setProofFile(null);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Impossible d'enregistrer la preuve.",
      );
    }
  };

  return (
    <div className="container-page max-w-4xl py-8">
      <Link
        to="/commandes"
        className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" /> Mes commandes
      </Link>

      <header className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {order.reference}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {order.type === "wallet_topup"
              ? "Recharge du portefeuille"
              : "Votre commande"}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="size-3.5" /> {formatDate(order.createdAt)}
          </p>
        </div>
        <OrderStatusBadge status={order.status} className="text-sm" />
      </header>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-5">
          <section className="rounded-lg border border-border bg-card p-5 shadow-card">
            <h2 className="text-base font-bold">Articles</h2>
            <ul className="mt-3 divide-y divide-border">
              {order.items.map((item) => (
                <li key={item.productId} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.gameName} × {item.quantity}
                      </p>
                      {Object.entries(item.playerFields ?? {}).map(
                        ([key, value]) =>
                          value ? (
                            <p
                              key={key}
                              className="text-[11px] text-muted-foreground"
                            >
                              {key} :{" "}
                              <span className="font-mono">{value}</span>
                            </p>
                          ) : null,
                      )}
                    </div>
                    <p className="shrink-0 text-sm font-bold">
                      {formatAr(item.priceAr * item.quantity)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="font-semibold">Total</span>
              <span className="font-extrabold text-instagram-rose">
                {formatAr(order.totalAr)}
              </span>
            </div>
          </section>

          <section className="rounded-lg border border-border bg-card p-5 shadow-card">
            <h2 className="text-base font-bold">Paiement</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Opérateur</dt>
                <dd className="font-medium uppercase">{order.operator}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Expéditeur</dt>
                <dd className="font-medium">
                  {order.senderName || "-"}
                  {order.senderPhone ? ` · ${order.senderPhone}` : ""}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Référence</dt>
                <dd className="font-mono font-medium">
                  {order.transactionRef || "-"}
                </dd>
              </div>
            </dl>

            <div className="mt-4">
              {order.proofPath ? (
                <ProofPreview path={order.proofPath} />
              ) : (
                <p className="flex items-center gap-2 rounded-md bg-muted p-3 text-xs text-muted-foreground">
                  <ImageIcon className="size-4" /> Aucune preuve envoyée pour
                  l'instant.
                </p>
              )}
            </div>
          </section>

          {canComplete ? (
            <section className="rounded-lg border border-border bg-card p-5 shadow-card">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <ShieldCheck className="size-4 text-instagram-rose" />
                {order.proofPath
                  ? "Corriger le paiement"
                  : "Compléter le paiement"}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Envoyez le montant exact puis joignez la capture de la
                transaction. La commande sera validée par notre équipe.
              </p>

              {completed ? (
                <p className="mt-4 flex items-center gap-2 rounded-md bg-instagram-green/10 p-3 text-sm font-medium text-instagram-green">
                  <CheckCircle2 className="size-4" /> Preuve enregistrée. Nous
                  vérifions votre paiement.
                </p>
              ) : (
                <>
                  <div className="mt-4">
                    <PaymentDetailsForm
                      values={values}
                      onChange={setValues}
                      proofFile={proofFile}
                      onProofChange={setProofFile}
                      disabled={attach.isPending}
                    />
                  </div>
                  {error ? (
                    <p className="mt-3 rounded-md bg-destructive/10 p-3 text-xs font-medium text-destructive">
                      {error}
                    </p>
                  ) : null}
                  <Button
                    className="mt-4 w-full"
                    disabled={attach.isPending}
                    onClick={() => void submitProof()}
                  >
                    {attach.isPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : null}
                    Enregistrer la preuve
                  </Button>
                </>
              )}
            </section>
          ) : null}
        </div>

        <aside className="space-y-5">
          <section className="rounded-lg border border-border bg-card p-5 shadow-card">
            <h2 className="text-base font-bold">Suivi</h2>
            <OrderTimeline order={order} className="mt-4" />
          </section>

          {order.deliveryNote ? (
            <section className="rounded-lg border border-instagram-green/30 bg-instagram-green/5 p-4 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-instagram-green">
                Note de livraison
              </p>
              <p className="mt-1 text-muted-foreground">{order.deliveryNote}</p>
            </section>
          ) : null}

          <section className="rounded-lg border border-border bg-card p-5 shadow-card">
            <h2 className="text-base font-bold">Besoin d'aide ?</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Envoyez-nous la référence {order.reference} sur WhatsApp.
            </p>
            <Button className="mt-3 w-full" variant="outline" asChild>
              <a href={whatsappLink(message)} target="_blank" rel="noreferrer">
                <MessageCircle className="size-4" /> {t("footer.contact")}
              </a>
            </Button>
          </section>
        </aside>
      </div>
    </div>
  );
}
