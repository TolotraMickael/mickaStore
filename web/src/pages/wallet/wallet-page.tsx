import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Fingerprint,
  KeyRound,
  Plus,
  RefreshCcw,
  Send,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useWalletTransactions } from "@/hooks/use-orders";
import { usePageMeta } from "@/hooks/use-page-meta";
import { formatAr, formatDate } from "@/lib/format";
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
  const positive = [
    "topup",
    "refund",
    "transfer_in",
  ].includes(transaction.type);

  return (
    <li className="flex items-start gap-3 py-3">
      <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-muted">
        <Icon
          className={`size-4 ${TRANSACTION_COLOR[transaction.type]}`}
        />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{transaction.label}</p>
        <p className="text-xs text-muted-foreground">
          {formatDate(transaction.createdAt)}
        </p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          Avant : {formatAr(transaction.balanceBeforeAr)} → Après :{" "}
          {formatAr(transaction.balanceAfterAr)}
        </p>
      </div>
      <p
        className={`shrink-0 text-sm font-extrabold ${
          positive ? "text-instagram-green" : "text-foreground"
        }`}
      >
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

  usePageMeta({
    title: "Mon portefeuille",
    description:
      "Gérez votre solde MickaStore, rechargez et transférez en toute sécurité.",
    canonicalPath: "/portefeuille",
  });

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

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
        {t("wallet.title")}
      </h1>

      <section className="relative mt-5 overflow-hidden rounded-2xl bg-brand-gradient p-6 text-white shadow-card-hover">
        <div
          aria-hidden="true"
          className="absolute -right-8 -top-10 size-40 rounded-full bg-white/15 blur-2xl"
        />
        <p className="text-sm text-white/80">{t("wallet.balance")}</p>
        <p className="mt-1 text-3xl font-black tracking-tight">
          {formatAr(profile?.balanceAr ?? 0)}
        </p>
        <p className="mt-1 text-xs text-white/70">
          {profile?.displayName || user.displayName || user.email}
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <Button
            className="bg-white text-instagram-rose hover:bg-white/90"
            asChild
          >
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
            <Badge variant="secondary">{t("common.comingSoon")}</Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Protégez vos paiements avec un code à 5 chiffres.
          </p>
        </article>

        <article className="rounded-lg border border-border bg-card p-5 shadow-card">
          <span className="grid size-10 place-items-center rounded-lg bg-brand-soft text-instagram-rose">
            <Fingerprint className="size-5" />
          </span>
          <div className="mt-3 flex items-center gap-2">
            <h2 className="text-sm font-bold">{t("wallet.fingerprint")}</h2>
            <Badge variant="secondary">{t("common.comingSoon")}</Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Déverrouillez votre portefeuille d'un simple toucher.
          </p>
        </article>
      </div>

      <section className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{t("wallet.history")}</h2>
          <Link
            to="/commandes"
            className="text-xs font-medium text-instagram-blue hover:underline"
          >
            {t("nav.orders")}
          </Link>
        </div>

        {transactions.isLoading ? (
          <div className="mt-3 space-y-2">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-full" />
            ))}
          </div>
        ) : (transactions.data ?? []).length === 0 ? (
          <div className="mt-3 rounded-lg border border-dashed border-border p-8 text-center">
            <span className="mx-auto grid size-11 place-items-center rounded-full bg-muted text-muted-foreground">
              <ArrowDownLeft className="size-5" />
            </span>
            <h3 className="mt-3 text-sm font-bold">{t("wallet.emptyTitle")}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("wallet.emptySubtitle")}
            </p>
            <Button className="mt-4" size="sm" asChild>
              <Link to="/recharger">
                <Plus className="size-4" /> {t("wallet.topup")}
              </Link>
            </Button>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-lg border border-border bg-card px-4 shadow-card">
            {(transactions.data ?? []).map((transaction) => (
              <TransactionRow key={transaction.id} transaction={transaction} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
