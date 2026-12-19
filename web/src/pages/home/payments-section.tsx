import { useTranslation } from "react-i18next";
import { Copy, Phone, ShieldCheck, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useStoreSettings } from "@/hooks/use-store-settings";
import { getEnabledPaymentOperators } from "@/lib/payment";

export function PaymentsSection() {
  const { t } = useTranslation();
  const settings = useStoreSettings();
  const operators = getEnabledPaymentOperators(settings);

  return (
    <section className="container-page py-12">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {t("home.paymentsTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("home.paymentsSubtitle")}
          </p>
        </div>
        <Badge variant="success" className="w-fit gap-1.5">
          <ShieldCheck className="size-3.5" />
          {t("game.securePayment")}
        </Badge>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {operators.map((operator) => (
          <article
            key={operator.id}
            className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 shadow-card transition-colors hover:border-instagram-rose/40"
          >
            <img
              src={operator.image}
              alt={operator.name}
              className="size-12 shrink-0 rounded-lg object-contain"
              loading="lazy"
            />
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold">{operator.name}</h3>
              <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                <Phone className="size-3.5" />
                {operator.number}
                <Copy className="size-3.5 opacity-60" aria-hidden="true" />
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {operator.holder}
              </p>
            </div>
          </article>
        ))}
      </div>

      <p className="mt-4 flex items-center gap-2 rounded-md bg-destructive/20 px-4 py-3 text-xs text-destructive">
        <TriangleAlert className="w-6 h-6 size-6" />
        Envoyez le montant exact, puis indiquez la référence de la transaction
        lors de la validation de votre commande.
      </p>
    </section>
  );
}
