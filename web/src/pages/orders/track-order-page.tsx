import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OrderStatusBadge, OrderTimeline } from "@/components/orders/order-status";
import { usePageMeta } from "@/hooks/use-page-meta";
import { formatAr, formatDate } from "@/lib/format";
import { trackOrder } from "@/lib/orders-api";

export default function TrackOrderPage() {
  const { t } = useTranslation();
  const [input, setInput] = useState("");
  const [reference, setReference] = useState<string | null>(null);

  usePageMeta({
    title: "Suivre une commande",
    description:
      "Suivez votre commande MickaStore avec son numéro de référence.",
    canonicalPath: "/suivi",
  });

  const query = useQuery({
    queryKey: ["track", reference],
    queryFn: () => trackOrder(reference!),
    enabled: Boolean(reference),
    retry: false,
  });

  return (
    <div className="container-page max-w-2xl py-10">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
        {t("orders.trackTitle")}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Entrez le numéro reçu après votre commande pour connaître son statut.
      </p>

      <form
        className="mt-6 flex flex-col gap-2 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          setReference(input.trim().toUpperCase());
        }}
      >
        <Input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={t("orders.trackPlaceholder")}
          required
          aria-label={t("orders.trackPlaceholder")}
          className="flex-1 font-mono uppercase"
        />
        <Button type="submit" disabled={query.isFetching}>
          {query.isFetching ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Search className="size-4" />
          )}
          {t("orders.trackButton")}
        </Button>
      </form>

      {query.isFetching ? (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Recherche en cours…
        </p>
      ) : null}

      {reference && !query.isFetching && !query.data ? (
        <div className="mt-5 rounded-lg border border-border bg-card p-6 shadow-card">
          <p className="text-sm text-muted-foreground">
            Aucune commande trouvée pour{" "}
            <span className="font-mono font-semibold text-foreground">
              {reference}
            </span>
            . Vérifiez le numéro ou contactez le support.
          </p>
        </div>
      ) : null}

      {query.data ? (
        <div className="mt-5 space-y-4">
          <section className="rounded-lg border border-border bg-card p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {query.data.reference}
                </p>
                <h2 className="mt-1 text-lg font-bold">
                  {query.data.type === "wallet_topup"
                    ? "Recharge du portefeuille"
                    : "Commande"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {formatDate(query.data.createdAt)}
                </p>
              </div>
              <OrderStatusBadge status={query.data.status} />
            </div>

            <ul className="mt-4 divide-y divide-border border-t border-border">
              {query.data.items.map((item) => (
                <li
                  key={item.productId}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {item.productName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.gameName} × {item.quantity}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-bold">
                    {formatAr(item.priceAr * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
              <span className="font-semibold">Total</span>
              <span className="font-extrabold text-instagram-rose">
                {formatAr(query.data.totalAr)}
              </span>
            </div>
          </section>

          <section className="rounded-lg border border-border bg-card p-5 shadow-card">
            <h2 className="text-base font-bold">Suivi</h2>
            <OrderTimeline order={query.data} className="mt-4" />
          </section>

          <p className="text-center text-[11px] text-muted-foreground">
            Seules les informations de commande sont affichées. Vos coordonnées
            restent privées.
          </p>
        </div>
      ) : null}
    </div>
  );
}
