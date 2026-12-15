import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Home, Package, User, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/store/ui-store";
import { useAuthStore } from "@/store/auth-store";

const ITEMS = [
  { to: "/", labelKey: "nav.home", icon: Home, end: true },
  // { to: "/cartes-cadeaux", labelKey: "nav.giftCards", icon: Gift },
  { to: "/commandes", labelKey: "nav.orders", icon: Package },
  { to: "/portefeuille", labelKey: "nav.wallet", icon: Wallet },
] as const;

export function BottomNav() {
  const { t } = useTranslation();
  const openAuth = useUiStore((state) => state.openAuth);
  const user = useAuthStore((state) => state.user);

  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-4 px-2 left-4 right-4 z-40 rounded-2xl border-t border-border bg-background/95 backdrop-blur-xl md:hidden">
      <div className="mx-auto grid max-w-md h-[64px] grid-cols-4">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={"end" in item ? item.end : false}
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center justify-center gap-1 px-1 pb-2 pt-2.5 text-[11px] font-medium text-muted-foreground transition-colors",
                  isActive && "text-instagram-rose",
                )
              }
            >
              <Icon className="size-5" strokeWidth={2.2} />
              {t(item.labelKey)}
            </NavLink>
          );
        })}
        {user ? (
          <NavLink
            to="/portefeuille"
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center justify-center gap-1 px-1 pb-2 pt-2.5 text-[11px] font-medium text-muted-foreground transition-colors",
                isActive && "text-instagram-rose",
              )
            }
          >
            <User className="size-5" strokeWidth={2.2} />
            {t("nav.account")}
          </NavLink>
        ) : (
          <button
            type="button"
            onClick={() => openAuth("login")}
            className="flex flex-col items-center justify-center gap-1 px-1 pb-2 pt-2.5 text-[11px] font-medium text-muted-foreground transition-colors"
          >
            <User className="size-5" strokeWidth={2.2} />
            {t("nav.login")}
          </button>
        )}
      </div>
    </nav>
  );
}
