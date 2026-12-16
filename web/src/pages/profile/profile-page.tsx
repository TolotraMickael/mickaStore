import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ChevronRight,
  LogOut,
  Mail,
  MessageCircle,
  Package,
  Search,
  ShieldCheck,
  User,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { usePageMeta } from "@/hooks/use-page-meta";
import { SUPPORT_EMAIL } from "@/lib/constants";
import { formatAr } from "@/lib/format";
import { whatsappLink } from "@/lib/whatsapp";
import { useAuthStore } from "@/store/auth-store";
import { useUiStore } from "@/store/ui-store";

function QuickLink({
  to,
  icon: Icon,
  label,
  hint,
}: {
  to: string;
  icon: LucideIcon;
  label: string;
  hint?: string;
}) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 rounded-lg border border-border bg-card p-4 shadow-card transition-colors hover:border-instagram-rose/40 hover:bg-accent"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-instagram-rose">
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{label}</span>
        {hint ? (
          <span className="block text-xs text-muted-foreground">{hint}</span>
        ) : null}
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}

export default function ProfilePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const status = useAuthStore((state) => state.status);
  const logout = useAuthStore((state) => state.logout);
  const openAuth = useUiStore((state) => state.openAuth);

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  usePageMeta({
    title: t("profile.title"),
    description: t("profile.subtitle"),
    canonicalPath: "/profile",
    noindex: true,
  });

  if (status === "loading") {
    return (
      <div className="container-page py-10">
        <Skeleton className="mx-auto h-72 w-full max-w-5xl rounded-2xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container-page py-16 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-soft text-instagram-rose">
          <User className="size-6" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold">{t("profile.title")}</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
          {t("profile.loginText")}
        </p>
        <Button className="mt-6" onClick={() => openAuth("login")}>
          {t("nav.login")}
        </Button>
      </div>
    );
  }

  const displayName =
    profile?.displayName || user.displayName || user.email || t("nav.account");
  const initials =
    displayName
      .split(" ")
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "MS";

  const onConfirmLogout = async () => {
    setBusy(true);
    try {
      await logout();
      setLogoutOpen(false);
      navigate("/");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-page py-8 pb-12 md:pb-8">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
        {t("profile.title")}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("profile.subtitle")}
      </p>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="flex flex-wrap items-center gap-4">
              <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-brand-gradient text-xl font-black text-white shadow-card">
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-xl font-extrabold tracking-tight">
                    {displayName}
                  </h2>
                  {profile?.role === "admin" ? (
                    <Badge variant="success">
                      <ShieldCheck className="size-3" />
                      {t("profile.adminBadge")}
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-0.5 truncate text-sm text-muted-foreground">
                  {profile?.email ?? user.email ?? t("profile.notProvided")}
                </p>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link to="/portefeuille">
                  <Wallet className="size-4" />
                  {formatAr(profile?.balanceAr ?? 0)}
                </Link>
              </Button>
            </div>

            <dl className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-muted/50 p-3">
                <dt className="text-xs text-muted-foreground">
                  {t("profile.balance")}
                </dt>
                <dd className="mt-1 text-sm font-bold">
                  {formatAr(profile?.balanceAr ?? 0)}
                </dd>
              </div>
              <div className="rounded-lg bg-muted/50 p-3">
                <dt className="text-xs text-muted-foreground">
                  {t("profile.phone")}
                </dt>
                <dd className="mt-1 text-sm font-bold">
                  {profile?.phone || t("profile.notProvided")}
                </dd>
              </div>
              <div className="rounded-lg bg-muted/50 p-3">
                <dt className="text-xs text-muted-foreground">
                  {t("profile.emailVerified")}
                </dt>
                <dd className="mt-1">
                  <Badge
                    variant={profile?.emailVerified ? "success" : "warning"}
                  >
                    {profile?.emailVerified
                      ? t("profile.verified")
                      : t("profile.unverified")}
                  </Badge>
                </dd>
              </div>
            </dl>
          </section>

          <section>
            <h2 className="text-lg font-bold">{t("profile.quickLinks")}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <QuickLink
                to="/portefeuille"
                icon={Wallet}
                label={t("nav.wallet")}
              />
              <QuickLink
                to="/commandes"
                icon={Package}
                label={t("nav.orders")}
              />
              <QuickLink
                to="/suivi"
                icon={Search}
                label={t("nav.track")}
              />
              <QuickLink
                to="/recharger"
                icon={Wallet}
                label={t("profile.topup")}
              />
              {profile?.role === "admin" ? (
                <QuickLink
                  to="/admin"
                  icon={ShieldCheck}
                  label="Administration"
                />
              ) : null}
            </div>
          </section>
        </div>

        <div className="space-y-5">
          <section className="rounded-lg border border-border bg-card p-5 shadow-card">
            <h2 className="text-sm font-bold">{t("profile.appearance")}</h2>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-sm text-muted-foreground">
                {t("theme.toggle")}
              </span>
              <ThemeToggle />
            </div>
          </section>

          <section className="rounded-lg border border-border bg-card p-5 shadow-card">
            <h2 className="text-sm font-bold">{t("profile.support")}</h2>
            <div className="mt-3 divide-y divide-border">
              <a
                href={whatsappLink("Bonjour MickaStore, j'ai besoin d'aide.")}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 py-3 text-sm font-medium transition-colors hover:text-instagram-rose"
              >
                <MessageCircle className="size-4 text-instagram-rose" />
                {t("profile.whatsapp")}
              </a>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="flex items-center gap-3 py-3 text-sm font-medium transition-colors hover:text-instagram-rose"
              >
                <Mail className="size-4 text-instagram-rose" />
                {t("profile.contactEmail")}
              </a>
              <Link
                to="/a-propos"
                className="flex items-center gap-3 py-3 text-sm font-medium transition-colors hover:text-instagram-rose"
              >
                <User className="size-4 text-instagram-rose" />
                {t("profile.about")}
              </Link>
            </div>
          </section>

          <Button
            variant="outline"
            className="w-full"
            onClick={() => setLogoutOpen(true)}
          >
            <LogOut className="size-4" />
            {t("nav.logout")}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        title={t("profile.logoutTitle")}
        description={t("profile.logoutDescription")}
        confirmLabel={t("nav.logout")}
        cancelLabel={t("common.cancel")}
        destructive
        loading={busy}
        onConfirm={onConfirmLogout}
      />
    </div>
  );
}
