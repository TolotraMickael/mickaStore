import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LogOut, ShoppingBag, User, Wallet, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { formatAr } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import { useCartStore } from "@/store/cart-store";
import { useUiStore } from "@/store/ui-store";

const NAV_ITEMS = [
  { to: "/", labelKey: "nav.home", end: true },
  { to: "/cartes-cadeaux", labelKey: "nav.giftCards" },
  { to: "/portefeuille", labelKey: "nav.wallet" },
  { to: "/commandes", labelKey: "nav.orders" },
] as const;

export function SiteHeader() {
  const { t } = useTranslation();
  const profile = useAuthStore((state) => state.profile);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const cartCount = useCartStore((state) => state.count());
  const openAuth = useUiStore((state) => state.openAuth);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const displayName = profile?.displayName || user?.displayName || "";
  const initials =
    displayName
      .split(" ")
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "MS";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="container-page flex h-16 items-center gap-3">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2 rounded-md focus-ring"
          aria-label="MickaStore"
        >
          <span className="grid size-9 place-items-center rounded-xl bg-brand-gradient text-white shadow-card">
            <Zap className="size-5" fill="currentColor" />
          </span>
          <span className="text-lg font-extrabold tracking-tight">
            Micka<span className="text-gradient">Store</span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={"end" in item ? item.end : false}
              className={({ isActive }) =>
                cn(
                  "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                  isActive && "bg-muted text-foreground",
                )
              }
            >
              {t(item.labelKey)}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {profile ? (
            <Link
              to="/portefeuille"
              className="hidden items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-semibold shadow-sm transition-colors hover:border-instagram-rose/40 sm:flex"
            >
              <Wallet className="size-4 text-instagram-rose" />
              {formatAr(profile.balanceAr)}
            </Link>
          ) : null}

          <Link
            to="/panier"
            className="relative inline-flex size-10 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-ring"
            aria-label={t("nav.orders")}
          >
            <ShoppingBag className="size-5" />
            {cartCount > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-instagram-rose text-[10px] font-bold text-white">
                {cartCount}
              </span>
            ) : null}
          </Link>

          <ThemeToggle />
          <LanguageSwitcher className="hidden sm:inline-flex" />

          {user ? (
            <div className="flex items-center gap-1">
              <Link
                to="/portefeuille"
                className="grid size-9 place-items-center rounded-full bg-brand-gradient text-xs font-bold text-white"
                title={displayName || t("nav.account")}
              >
                {initials}
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setLogoutOpen(true)}
                aria-label={t("nav.logout")}
                title={t("nav.logout")}
              >
                <LogOut className="size-4" />
              </Button>
            </div>
          ) : (
            <Button
              onClick={() => openAuth("login")}
              className="h-9 min-w-9 px-2 sm:px-4"
            >
              <User className="size-6 sm:hidden" />
              <span className="hidden sm:inline">{t("nav.login")}</span>
            </Button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        title="Se déconnecter ?"
        description="Vous devrez vous reconnecter pour suivre vos commandes et recharger votre portefeuille."
        confirmLabel="Se déconnecter"
        cancelLabel="Annuler"
        destructive
        onConfirm={async () => {
          await logout();
          setLogoutOpen(false);
        }}
      />
    </header>
  );
}
