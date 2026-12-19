import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { AuthDialog } from "@/components/auth/auth-dialog";
import { BottomNav } from "@/components/layout/bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { useIntegrations } from "@/hooks/use-integrations";
import { useStoreSettings } from "@/hooks/use-store-settings";
import { refreshStoreSettings } from "@/lib/store-settings";
import { useAuthStore } from "@/store/auth-store";
import { useThemeStore } from "@/store/theme-store";

export function AppShell() {
  const initAuth = useAuthStore((state) => state.init);
  const initTheme = useThemeStore((state) => state.initTheme);
  const { pathname } = useLocation();
  const settings = useStoreSettings();

  useEffect(() => {
    initTheme();
  }, [initTheme]);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    void refreshStoreSettings();
  }, []);

  useIntegrations();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      {settings.bannerEnabled && settings.bannerText.trim() ? (
        <div className="border-b border-instagram-rose/20 bg-brand-soft px-4 py-2 text-center text-xs font-semibold text-instagram-rose">
          {settings.bannerText}
        </div>
      ) : null}
      {settings.maintenance ? (
        <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center text-xs font-medium text-amber-700 dark:text-amber-300">
          Boutique en maintenance : les nouvelles commandes peuvent être temporairement indisponibles.
        </div>
      ) : null}
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
      <BottomNav />
      <AuthDialog />
    </div>
  );
}
