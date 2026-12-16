import { useMemo, useState } from "react";
import {
  BadgeCheck,
  Check,
  Clock,
  Loader2,
  LogOut,
  RefreshCcw,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderStatusBadge } from "@/components/orders/order-status";
import { ProofPreview } from "@/components/orders/proof-preview";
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
import { useAuthStore } from "@/store/auth-store";
import type { Order } from "@/types/orders";

type Filter = "todo" | "delivered" | "all";
type NoteAction = "reject" | "refund";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "todo", label: "À vérifier" },
  { id: "delivered", label: "Livrées" },
  { id: "all", label: "Toutes" },
];

export default function AdminPage() {
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const signIn = useAuthStore((state) => state.signIn);
  const logout = useAuthStore((state) => state.logout);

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
  const [notice, setNotice] = useState<string | null>(null);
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
    return {
      todo: list.filter(
        (order) => order.status === "pending" || order.status === "processing",
      ).length,
      delivered: list.filter((order) => order.status === "delivered").length,
      all: list.length,
    };
  }, [orders.data]);

  const filtered = useMemo(() => {
    const list = orders.data ?? [];
    if (filter === "todo") {
      return list.filter(
        (order) => order.status === "pending" || order.status === "processing",
      );
    }
    if (filter === "delivered") {
      return list.filter((order) => order.status === "delivered");
    }
    return list;
  }, [orders.data, filter]);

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
        caught instanceof Error
          ? `Erreur : ${caught.message}`
          : "Action impossible.",
      );
    }
  };

  if (!isFirebaseConfigured) {
    return (
      <div className="container-page max-w-md py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-instagram-yellow" />
        <h1 className="mt-3 text-xl font-extrabold">Firebase requis</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          L'espace admin utilise Firebase Auth et Firestore. Renseignez
          `web/.env.local`.
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container-page max-w-sm py-16">
        <h1 className="text-center text-2xl font-extrabold">
          Espace administrateur
        </h1>
        <p className="mt-1 text-center text-sm text-muted-foreground">
          Connexion réservée à l'équipe MickaStore.
        </p>
        <form
          className="mt-6 space-y-3 rounded-lg border border-border bg-card p-5 shadow-card"
          onSubmit={(event) => {
            event.preventDefault();
            setLoginError(null);
            setLoggingIn(true);
            void signIn(email.trim(), password)
              .catch((caught: unknown) =>
                setLoginError(
                  caught instanceof Error
                    ? caught.message
                    : "Connexion impossible.",
                ),
              )
              .finally(() => setLoggingIn(false));
          }}
        >
          <label className="block text-sm font-medium">
            E-mail
            <Input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              className="mt-1"
            />
          </label>
          <label className="block text-sm font-medium">
            Mot de passe
            <Input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoComplete="current-password"
              className="mt-1"
            />
          </label>
          {loginError ? (
            <p className="rounded-md bg-destructive/10 p-2 text-xs text-destructive">
              {loginError}
            </p>
          ) : null}
          <Button className="w-full" type="submit" disabled={loggingIn}>
            {loggingIn ? <Loader2 className="size-4 animate-spin" /> : null}
            Se connecter
          </Button>
        </form>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="container-page max-w-md py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-instagram-red" />
        <h1 className="mt-3 text-xl font-extrabold">Accès refusé</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Le compte {user.email} n'a pas le rôle administrateur. Dans Firestore,
          le document <code>users/{user.uid}</code> doit contenir{" "}
          <code>role: "admin"</code>.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <LogoutButton logout={logout} label="Se déconnecter" />
          <Button variant="ghost" asChild>
            <a href={`mailto:support@mickastore.mg`}>Contacter le support</a>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Administration
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {counts.todo} commande{counts.todo > 1 ? "s" : ""} à vérifier ·{" "}
            {user.email}
          </p>
        </div>
        <LogoutButton logout={logout} label="Déconnexion" size="sm" />
      </header>

      <div className="mt-5 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              filter === item.id
                ? "border-instagram-rose bg-brand-soft text-instagram-rose"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {item.label}
            <span className="rounded-full bg-muted px-1.5 text-[10px]">
              {counts[item.id]}
            </span>
          </button>
        ))}
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          onClick={() => void orders.refetch()}
          disabled={orders.isFetching}
        >
          {orders.isFetching ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <RefreshCcw className="size-4" />
          )}
          Rafraîchir
        </Button>
      </div>

      {notice ? (
        <p className="mt-4 rounded-md bg-brand-soft p-3 text-sm font-medium text-instagram-rose">
          {notice}
        </p>
      ) : null}

      {orders.isLoading ? (
        <div className="mt-4 space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-44 w-full" />
          ))}
        </div>
      ) : null}

      {orders.isError ? (
        <p className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          Impossible de charger les commandes. Vérifiez les règles Firestore et
          vos droits admin.
        </p>
      ) : null}

      {!orders.isLoading && filtered.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-border p-10 text-center">
          <Search className="mx-auto size-6 text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">
            Aucune commande dans cette vue.
          </p>
        </div>
      ) : null}

      <ul className="mt-4 space-y-4">
        {filtered.map((order) => {
          const busy =
            validate.isPending ||
            reject.isPending ||
            refund.isPending ||
            processing.isPending;
          return (
            <li
              key={order.id}
              className="rounded-lg border border-border bg-card p-4 shadow-card"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-muted-foreground">
                      {order.reference}
                    </span>
                    <OrderStatusBadge status={order.status} />
                    {order.type === "wallet_topup" ? (
                      <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold text-instagram-rose">
                        Portefeuille
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm font-bold">
                    {order.userEmail ?? "Client"} ·{" "}
                    <span className="font-normal text-muted-foreground">
                      {order.userPhone ?? "téléphone inconnu"}
                    </span>
                  </p>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="size-3.5" /> {formatDate(order.createdAt)}
                  </p>
                </div>
                <p className="text-lg font-extrabold text-instagram-rose">
                  {formatAr(order.totalAr)}
                </p>
              </div>

              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <div>
                  <ul className="divide-y divide-border rounded-md border border-border">
                    {order.items.map((item) => (
                      <li key={item.productId} className="px-3 py-2 text-sm">
                        <p className="font-semibold">{item.productName}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.gameName} × {item.quantity} ·{" "}
                          {formatAr(item.priceAr * item.quantity)}
                        </p>
                        {Object.entries(item.playerFields ?? {}).map(
                          ([key, value]) =>
                            value ? (
                              <p
                                key={key}
                                className="text-[11px] text-muted-foreground"
                              >
                                {key} :{" "}
                                <span className="font-mono font-semibold text-foreground">
                                  {value}
                                </span>
                              </p>
                            ) : null,
                        )}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Paiement : <span className="uppercase">{order.operator}</span>{" "}
                    · {order.senderName || "—"} ·{" "}
                    <span className="font-mono">
                      {order.transactionRef || "sans référence"}
                    </span>
                  </p>
                </div>
                <div>
                  {order.proofPath ? (
                    <ProofPreview path={order.proofPath} />
                  ) : (
                    <p className="rounded-md bg-instagram-yellow/10 p-3 text-xs text-instagram-yellow">
                      Aucune preuve de paiement envoyée.
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                {order.status === "pending" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      void runAction(
                        () => processing.mutateAsync(order),
                        `Commande ${order.reference} prise en charge.`,
                      )
                    }
                  >
                    Prendre en charge
                  </Button>
                ) : null}
                {order.status === "pending" || order.status === "processing" ? (
                  <>
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void runAction(
                          () => validate.mutateAsync({ order }),
                          `Commande ${order.reference} validée${
                            order.type === "wallet_topup"
                              ? " et portefeuille crédité"
                              : ""
                          }.`,
                        )
                      }
                    >
                      <BadgeCheck className="size-4" /> Valider
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        setNote("");
                        setNoteDialog({ order, action: "reject" });
                      }}
                    >
                      <X className="size-4" /> Rejeter
                    </Button>
                  </>
                ) : null}
                {order.status === "delivered" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => {
                      setNote("");
                      setNoteDialog({ order, action: "refund" });
                    }}
                  >
                    <RefreshCcw className="size-4" /> Rembourser
                  </Button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      <Dialog
        open={noteDialog !== null}
        onOpenChange={(open) => {
          if (!open) setNoteDialog(null);
        }}
      >
        <DialogContent>
          <DialogTitle>
            {noteDialog?.action === "refund" ? "Rembourser" : "Rejeter"} la
            commande
          </DialogTitle>
          <DialogDescription className="mt-1">
            {noteDialog?.order.reference} — le motif sera visible par le client
            dans le suivi.
            {noteDialog?.action === "refund"
              ? " Le montant sera recrédité sur le portefeuille."
              : ""}
          </DialogDescription>
          <Input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Motif (facultatif)"
            className="mt-4"
          />
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setNoteDialog(null)}>
              Annuler
            </Button>
            <Button
              disabled={
                validate.isPending || reject.isPending || refund.isPending
              }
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
                    ? `Commande ${order.reference} remboursée.`
                    : `Commande ${order.reference} rejetée.`,
                );
                setNoteDialog(null);
              }}
            >
              <Check className="size-4" /> Confirmer
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function LogoutButton({
  logout,
  label,
  size = "md",
}: {
  logout: () => Promise<void>;
  label: string;
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size={size} onClick={() => setOpen(true)}>
        <LogOut className="size-4" /> {label}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Se déconnecter ?"
        description="Vous serez redirigé vers la page de connexion."
        confirmLabel="Se déconnecter"
        cancelLabel="Annuler"
        destructive
        onConfirm={async () => {
          await logout();
          setOpen(false);
        }}
      />
    </>
  );
}
