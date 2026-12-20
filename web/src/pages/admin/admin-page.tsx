import { useMemo, useState, type ReactNode } from "react";
import {
  BadgeCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  Loader2,
  RefreshCcw,
  Search,
  ShieldAlert,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { AdminPanel } from "@/components/admin/admin-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderTimeline } from "@/components/orders/order-status";
import { ProofPreview } from "@/components/orders/proof-preview";
import { ALL_GAMES } from "@/data/catalog";
import {
  useAdminOrders,
  useProcessingOrder,
  useRefundOrder,
  useRejectOrder,
  useValidateOrder,
} from "@/hooks/use-orders";
import { usePageMeta } from "@/hooks/use-page-meta";
import { formatAr, formatDate } from "@/lib/format";
import { isFirebaseConfigured } from "@/lib/firebase";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import type { Order, OrderStatus } from "@/types/orders";

type Filter = "todo" | "processing" | "delivered" | "rejected" | "refunded" | "all";
type NoteAction = "reject" | "refund";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Toutes" },
  { id: "todo", label: "En attente" },
  { id: "processing", label: "En cours" },
  { id: "delivered", label: "Livrées" },
  { id: "rejected", label: "Rejetées" },
  { id: "refunded", label: "Annulées" },
];

const STATUS_META: Record<OrderStatus, { label: string; className: string }> = {
  pending: {
    label: "En attente",
    className: "border-amber-500/25 bg-amber-500/10 text-amber-400",
  },
  processing: {
    label: "En cours",
    className: "border-sky-500/25 bg-sky-500/10 text-sky-400",
  },
  delivered: {
    label: "Livré",
    className: "border-emerald-500/25 bg-emerald-500/10 text-emerald-400",
  },
  rejected: {
    label: "Rejeté",
    className: "border-amber-500/25 bg-amber-500/10 text-amber-400",
  },
  refunded: {
    label: "Annulé",
    className: "border-red-500/25 bg-red-500/10 text-red-400",
  },
};

function StatusPill({ status }: { status: OrderStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide",
        meta.className,
      )}
    >
      {meta.label}
    </span>
  );
}

function CopyPill({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Navigation privée ou permission refusée : on ignore.
    }
  };
  return (
    <button
      type="button"
      onClick={() => void copy()}
      title="Copier"
      className="inline-flex max-w-full items-center gap-2 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-input)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--admin-text-secondary)] transition-colors hover:border-[var(--brand-rose)]/40"
    >
      <span className="truncate">
        {label}: {value}
      </span>
      {copied ? (
        <Check className="size-3 shrink-0 text-emerald-400" />
      ) : (
        <Copy className="size-3 shrink-0 text-[var(--admin-text-muted)]" />
      )}
    </button>
  );
}

function AdminStat({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string | number;
  icon: ReactNode;
  tone: "amber" | "sky" | "emerald" | "rose";
}) {
  const tones = {
    amber: "border-amber-500/20 bg-amber-500/10 text-amber-400",
    sky: "border-sky-500/20 bg-sky-500/10 text-sky-400",
    emerald: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
    rose: "border-[var(--brand-rose)]/20 bg-[var(--brand-rose)]/10 text-[var(--brand-rose)]",
  } as const;
  return (
    <AdminPanel className="flex items-center justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-[var(--admin-text-muted)]">{label}</p>
        <p className="mt-1 truncate text-xl font-extrabold text-[var(--admin-text)] sm:text-2xl">
          {value}
        </p>
      </div>
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl border", tones[tone])}>
        {icon}
      </span>
    </AdminPanel>
  );
}

function gameImageFor(gameId: string): string | undefined {
  return ALL_GAMES.find((game) => game.id === gameId)?.image;
}

function orderUid(order: Order): string {
  const fields = order.items[0]?.playerFields ?? {};
  const value = Object.values(fields).find((item) => item?.trim());
  return value || order.userEmail || "-";
}

function orderSearchText(order: Order): string {
  const fields = Object.values(order.items[0]?.playerFields ?? {}).join(" ");
  return [order.reference, order.userEmail, order.userPhone, fields]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function isToday(timestamp: number): boolean {
  const now = new Date();
  const value = new Date(timestamp);
  return (
    value.getDate() === now.getDate() &&
    value.getMonth() === now.getMonth() &&
    value.getFullYear() === now.getFullYear()
  );
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString("fr-MG", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminPage() {
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const signIn = useAuthStore((state) => state.signIn);

  const isAdmin = profile?.role === "admin";
  const orders = useAdminOrders(isAdmin);
  const validate = useValidateOrder();
  const reject = useRejectOrder();
  const refund = useRefundOrder();
  const processing = useProcessingOrder();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [filter, setFilter] = useState<Filter>("todo");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [detailsOrder, setDetailsOrder] = useState<Order | null>(null);
  const [noteDialog, setNoteDialog] = useState<{
    order: Order;
    action: NoteAction;
  } | null>(null);
  const [note, setNote] = useState("");

  usePageMeta({
    title: "Espace administrateur",
    description: "Validation des paiements et suivi des commandes MickaStore.",
    canonicalPath: "/admin",
    noindex: true,
  });

  const counts = useMemo(() => {
    const list = orders.data ?? [];
    const deliveredToday = list.filter(
      (order) => order.status === "delivered" && isToday(order.updatedAt),
    );
    return {
      todo: list.filter((order) => order.status === "pending").length,
      processing: list.filter((order) => order.status === "processing").length,
      delivered: deliveredToday.length,
      revenue: deliveredToday.reduce((sum, order) => sum + order.totalAr, 0),
      rejected: list.filter((order) => order.status === "rejected").length,
      refunded: list.filter((order) => order.status === "refunded").length,
      all: list.length,
    };
  }, [orders.data]);

  const filtered = useMemo(() => {
    const list = orders.data ?? [];
    const term = search.trim().toLowerCase();
    return list.filter((order) => {
      const byFilter =
        filter === "all" ||
        (filter === "todo" && order.status === "pending") ||
        (filter === "processing" && order.status === "processing") ||
        order.status === filter;
      const bySearch = !term || orderSearchText(order).includes(term);
      return byFilter && bySearch;
    });
  }, [orders.data, filter, search]);

  const runAction = async (
    action: () => Promise<unknown>,
    successMessage: string,
  ) => {
    setNotice(null);
    try {
      await action();
      setNotice(successMessage);
    } catch (caught) {
      setNotice(
        caught instanceof Error ? `Erreur : ${caught.message}` : "Action impossible.",
      );
    }
  };

  if (!isFirebaseConfigured) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-amber-400" />
        <h1 className="mt-3 text-xl font-extrabold text-[var(--admin-text)]">Firebase requis</h1>
        <p className="mt-2 text-sm text-[var(--admin-text-muted)]">
          L'espace admin utilise Firebase Auth et Firestore. Renseignez{" "}
          <code>web/.env.local</code>.
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-sm py-16">
        <h1 className="text-center text-2xl font-extrabold text-[var(--admin-text)]">
          Espace administrateur
        </h1>
        <p className="mt-1 text-center text-sm text-[var(--admin-text-muted)]">
          Connexion réservée à l'équipe MickaStore.
        </p>
        <form
          className="admin-panel mt-6 space-y-3 p-5"
          onSubmit={(event) => {
            event.preventDefault();
            setLoginError(null);
            setLoggingIn(true);
            void signIn(email.trim(), password)
              .catch((caught: unknown) =>
                setLoginError(
                  caught instanceof Error ? caught.message : "Connexion impossible.",
                ),
              )
              .finally(() => setLoggingIn(false));
          }}
        >
          <label className="block text-sm font-medium text-[var(--admin-text-secondary)]">
            E-mail
            <Input
              type="email"
              className="admin-input mt-1"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
            />
          </label>
          <label className="block text-sm font-medium text-[var(--admin-text-secondary)]">
            Mot de passe
            <Input
              type="password"
              className="admin-input mt-1"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoComplete="current-password"
            />
          </label>
          {loginError ? (
            <p className="rounded-md bg-red-500/10 p-2 text-xs text-red-400">
              {loginError}
            </p>
          ) : null}
          <Button className="admin-gradient w-full !text-[var(--brand-on-solid)]" type="submit" disabled={loggingIn}>
            {loggingIn ? <Loader2 className="size-4 animate-spin" /> : null}
            Se connecter
          </Button>
        </form>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-red-400" />
        <h1 className="mt-3 text-xl font-extrabold text-[var(--admin-text)]">Accès refusé</h1>
        <p className="mt-2 text-sm text-[var(--admin-text-muted)]">
          Le compte {user.email} n'a pas le rôle administrateur.
        </p>
      </div>
    );
  }

  const busy =
    validate.isPending || reject.isPending || refund.isPending || processing.isPending;

  const orderActions = (order: Order, compact = false) => (
    <div className={cn("flex flex-wrap items-center gap-2", compact && "flex-col")}>
      {order.status === "pending" ? (
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void runAction(
              () => processing.mutateAsync(order),
              `Commande ${order.reference} prise en charge.`,
            )
          }
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface-alt)] px-3 text-xs font-semibold text-[var(--admin-text-secondary)] hover:text-[var(--admin-text)] disabled:opacity-50"
        >
          Prendre en charge
        </button>
      ) : null}
      {order.status === "pending" || order.status === "processing" ? (
        <>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void runAction(
                () => validate.mutateAsync({ order }),
                `Commande ${order.reference} validée${
                  order.type === "wallet_topup" ? " et portefeuille crédité" : ""
                }.`,
              )
            }
            className={cn(
              "admin-gradient inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold text-[var(--brand-on-solid)] disabled:opacity-50",
              compact && "w-full",
            )}
          >
            <BadgeCheck className="size-4" /> Valider & Livrer
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setNote("");
              setNoteDialog({ order, action: "reject" });
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 text-xs font-semibold text-amber-400 hover:bg-amber-500/20 disabled:opacity-50"
          >
            <X className="size-4" /> Rejeter
          </button>
        </>
      ) : null}
      {order.status === "delivered" ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setNote("");
            setNoteDialog({ order, action: "refund" });
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-500/25 bg-red-500/10 px-3 text-xs font-semibold text-red-400 hover:bg-red-500/20 disabled:opacity-50"
        >
          <RefreshCcw className="size-4" /> Annuler
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => setDetailsOrder(order)}
        aria-label={`Détails ${order.reference}`}
        className="grid size-9 place-items-center rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]"
      >
        <Eye className="size-4" />
      </button>
    </div>
  );

  return (
    <div className="space-y-6 text-[var(--admin-text)]">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--admin-text)]">
            Commandes
          </h1>
          <p className="mt-1 text-sm text-[var(--admin-text-muted)]">
            Suivez, validez et traitez les recharges et cartes cadeaux des clients.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void orders.refetch()}
          disabled={orders.isFetching}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 text-sm font-semibold text-[var(--admin-text-secondary)] transition-colors hover:text-[var(--admin-text)] disabled:opacity-50"
        >
          {orders.isFetching ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCcw className="size-4" />
          )}
          Rafraîchir
        </button>
      </header>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <AdminStat
          label="En attente"
          value={counts.todo}
          icon={<Clock className="size-5" />}
          tone="amber"
        />
        <AdminStat
          label="En cours"
          value={counts.processing}
          icon={<Zap className="size-5" />}
          tone="sky"
        />
        <AdminStat
          label="Livrées aujourd'hui"
          value={counts.delivered}
          icon={<CheckCircle2 className="size-5" />}
          tone="emerald"
        />
        <AdminStat
          label="Chiffre du jour"
          value={formatAr(counts.revenue)}
          icon={<Wallet className="size-5" />}
          tone="rose"
        />
      </div>

      <AdminPanel className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--admin-text-faint)]" />
          <input
            className="admin-input pl-9"
            placeholder="Rechercher par ID, joueur (UID) ou téléphone..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:pb-0">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`admin-chip shrink-0 ${
                filter === item.id ? "admin-chip-active" : ""
              }`}
            >
              {item.label} <span className="opacity-70">({counts[item.id]})</span>
            </button>
          ))}
        </div>
      </AdminPanel>

      {notice ? (
        <p className="rounded-lg border border-[var(--brand-rose)]/20 bg-[var(--brand-rose)]/10 p-3 text-sm font-semibold text-[var(--brand-rose)]">
          {notice}
        </p>
      ) : null}

      {orders.isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-48 rounded-xl bg-[var(--admin-surface)]" />
          ))}
        </div>
      ) : null}

      {orders.isError ? (
        <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
          Impossible de charger les commandes. Vérifiez les règles Firestore et vos
          droits admin.
        </p>
      ) : null}

      {!orders.isLoading && filtered.length === 0 ? (
        <AdminPanel className="p-10 text-center text-sm text-[var(--admin-text-muted)]">
          Aucune commande dans cette vue.
        </AdminPanel>
      ) : null}

      <AdminPanel className="hidden overflow-hidden lg:block">
        <div className="border-b border-[var(--admin-border)] px-5 py-4">
          <h2 className="text-sm font-bold text-[var(--admin-text)]">Liste des commandes</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] text-left text-xs">
            <thead className="bg-[var(--admin-hover)] text-[10px] uppercase tracking-wider text-[var(--admin-text-muted)]">
              <tr>
                {["Commande / Date", "Client", "Jeu & Pack", "Identifiant (UID)", "Paiement", "Statut", "Actions"].map(
                  (header) => (
                    <th key={header} className="px-4 py-3 font-semibold">
                      {header}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filtered.map((order) => {
                const item = order.items[0];
                const image = gameImageFor(item?.gameId ?? "");
                return (
                  <tr key={order.id} className="hover:bg-[var(--admin-hover)]">
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-[var(--admin-text)]">{order.reference}</p>
                      <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
                        Aujourd'hui, {formatTime(order.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[var(--admin-text-secondary)]">
                        {order.userEmail ?? "Client"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
                        {order.userPhone ?? "-"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {image ? (
                          <img src={image} alt="" className="size-9 rounded-lg object-cover" />
                        ) : (
                          <span className="grid size-9 place-items-center rounded-lg bg-[var(--admin-input)] text-[10px] font-bold text-[var(--admin-text-muted)]">
                            {order.type === "wallet_topup" ? "MS" : "-"}
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-[var(--admin-text-secondary)]">
                            {item?.gameName ??
                              (order.type === "wallet_topup"
                                ? "Portefeuille"
                                : "Commande")}
                          </span>
                          <span className="block truncate text-[11px] text-[var(--admin-text-muted)]">
                            {item?.productName ?? "Recharge"}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <CopyPill label="UID" value={orderUid(order)} />
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold uppercase text-[var(--admin-text-secondary)]">
                        {order.operator}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <span className="font-bold text-[var(--admin-text)]">
                          {formatAr(order.totalAr)}
                        </span>
                        <Badge variant="success">Payé</Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill status={order.status} />
                    </td>
                    <td className="px-4 py-3">{orderActions(order)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </AdminPanel>

      <div className="space-y-3 lg:hidden">
        {filtered.map((order) => {
          const item = order.items[0];
          const image = gameImageFor(item?.gameId ?? "");
          return (
            <AdminPanel key={order.id} className="p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-xs font-bold text-[var(--admin-text-muted)]">
                  {order.reference} • {formatTime(order.createdAt)}
                </p>
                <StatusPill status={order.status} />
              </div>
              <div className="mt-3 flex items-center gap-3">
                {image ? (
                  <img src={image} alt="" className="size-11 rounded-lg object-cover" />
                ) : (
                  <span className="grid size-11 place-items-center rounded-lg bg-[var(--admin-input)] text-[10px] font-bold text-[var(--admin-text-muted)]">
                    MS
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--admin-text)]">
                    {item?.gameName ?? "Portefeuille"} • {item?.productName ?? "Recharge"}
                  </p>
                  <p className="truncate text-[11px] text-[var(--admin-text-muted)]">
                    {order.userEmail ?? "Client"} • {order.userPhone ?? "-"}
                  </p>
                </div>
              </div>
              <div className="mt-3">
                <CopyPill label="UID" value={orderUid(order)} />
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--admin-text-secondary)]">
                  {order.operator} • {formatAr(order.totalAr)}
                </p>
                <Badge variant="success">Payé</Badge>
              </div>
              <div className="mt-4 border-t border-[var(--admin-border)] pt-3">
                {orderActions(order, true)}
              </div>
            </AdminPanel>
          );
        })}
      </div>

      <Dialog
        open={detailsOrder !== null}
        onOpenChange={(open) => {
          if (!open) setDetailsOrder(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text)]">
          <DialogTitle>{detailsOrder?.reference}</DialogTitle>
          <DialogDescription className="text-[var(--admin-text-muted)]">
            {detailsOrder ? formatDate(detailsOrder.createdAt) : ""}
          </DialogDescription>
          {detailsOrder ? (
            <div className="mt-4 space-y-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <StatusPill status={detailsOrder.status} />
                <span className="font-extrabold text-[var(--brand-rose)]">
                  {formatAr(detailsOrder.totalAr)}
                </span>
              </div>
              <div className="space-y-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] p-3">
                {detailsOrder.items.map((item) => (
                  <div key={item.productId} className="text-xs">
                    <p className="font-bold text-[var(--admin-text)]">
                      {item.gameName} • {item.productName}
                    </p>
                    <p className="text-[var(--admin-text-muted)]">
                      × {item.quantity} · {formatAr(item.priceAr * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-[var(--admin-text-muted)]">
                {detailsOrder.operator} · {detailsOrder.senderName} ·{" "}
                <span className="font-mono">{detailsOrder.transactionRef}</span>
              </p>
              {detailsOrder.proofPath ? (
                <ProofPreview path={detailsOrder.proofPath} />
              ) : null}
              <OrderTimeline order={detailsOrder} />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={noteDialog !== null}
        onOpenChange={(open) => {
          if (!open) setNoteDialog(null);
        }}
      >
        <DialogContent className="border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text)]">
          <DialogTitle>
            {noteDialog?.action === "refund" ? "Annuler" : "Rejeter"} la commande
          </DialogTitle>
          <DialogDescription className="text-[var(--admin-text-muted)]">
            {noteDialog?.order.reference} - le motif sera visible par le client
            dans le suivi.
          </DialogDescription>
          <Input
            className="admin-input mt-4"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Motif (facultatif)"
          />
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNoteDialog(null)}
              className="h-10 rounded-lg border border-[var(--admin-border)] px-4 text-sm font-semibold text-[var(--admin-text-muted)]"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={validate.isPending || reject.isPending || refund.isPending}
              onClick={() => {
                if (!noteDialog) return;
                const { order, action } = noteDialog;
                const trimmed = note.trim() || undefined;
                void runAction(
                  () =>
                    action === "refund"
                      ? refund.mutateAsync({ order, note: trimmed })
                      : reject.mutateAsync({ order, note: trimmed }),
                  action === "refund"
                    ? `Commande ${order.reference} annulée.`
                    : `Commande ${order.reference} rejetée.`,
                );
                setNoteDialog(null);
              }}
              className="admin-gradient inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-bold text-[var(--brand-on-solid)] disabled:opacity-50"
            >
              <Check className="size-4" /> Confirmer
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
