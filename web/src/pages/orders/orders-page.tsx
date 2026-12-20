import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronRight, PackageSearch, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusBadge } from "@/components/orders/order-status";
import { useMyOrders } from "@/hooks/use-orders";
import { usePageMeta } from "@/hooks/use-page-meta";
import { formatAr, formatDate } from "@/lib/format";
import { useAuthStore } from "@/store/auth-store";
import { useUiStore } from "@/store/ui-store";

export default function OrdersPage() {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const openAuth = useUiStore((state) => state.openAuth);
  const orders = useMyOrders(user?.uid);

  usePageMeta({
    title: "Mes commandes",
    description: "Retrouvez l'historique et le statut de vos commandes.",
    canonicalPath: "/commandes",
  });

  if (!user) {
    return (
      <div className="container-page py-8">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {t("orders.title")}
        </h1>
        <div className="mt-6 rounded-lg border border-border bg-card p-8 text-center shadow-card">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-brand-soft text-instagram-rose">
            <PackageSearch className="size-6" />
          </span>
          <p className="mx-auto mt-4 max-w-sm text-sm text-muted-foreground">
            Connectez-vous pour retrouver vos commandes, ou suivez une commande
            avec son numéro.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button onClick={() => openAuth("login")}>{t("nav.login")}</Button>
            <Button variant="outline" asChild>
              <Link to="/suivi">
                <Search className="size-4" /> {t("nav.track")}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {t("orders.title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Suivez vos recharges et cartes cadeaux en temps réel.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link to="/suivi">
            <Search className="size-4" /> {t("nav.track")}
          </Link>
        </Button>
      </div>

      {orders.isLoading ? (
        <div className="mt-6 space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-24 w-full" />
          ))}
        </div>
      ) : null}

      {orders.isError ? (
        <p className="mt-6 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          Impossible de charger vos commandes. Réessayez dans un instant.
        </p>
      ) : null}

      {!orders.isLoading && !orders.isError && (orders.data ?? []).length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-border p-10 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
            <PackageSearch className="size-6" />
          </span>
          <h2 className="mt-4 text-base font-bold">{t("orders.emptyTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("orders.emptySubtitle")}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button asChild>
              <Link to="/">{t("home.heroCta")}</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/suivi">{t("nav.track")}</Link>
            </Button>
          </div>
        </div>
      ) : null}

      <ul className="mt-6 space-y-3">
        {(orders.data ?? []).map((order) => (
          <li key={order.id}>
            <Link
              to={`/commande/${order.id}`}
              className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 shadow-card transition-colors hover:border-instagram-rose/40"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-muted-foreground">
                    {order.reference}
                  </span>
                  <OrderStatusBadge status={order.status} />
                </div>
                <p className="mt-1 truncate text-sm font-bold">
                  {order.items
                    .map((item) => `${item.productName} - ${item.gameName}`)
                    .join(", ") || "Commande"}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatDate(order.createdAt)} · {order.items.length}{" "}
                  article{order.items.length > 1 ? "s" : ""}
                </p>
              </div>
              <div className="shrink-0 text-right flex flex-col items-end gap-2">
                <p className="text-sm font-extrabold">
                  {formatAr(order.totalAr)}
                </p>
                <span className="mt-1 inline-flex items-center text-xs text-muted-foreground">
                  Détails <ChevronRight className="size-3.5" />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
