import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { AuthDialog } from "@/components/auth/auth-dialog";
import { BottomNav } from "@/components/layout/bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { useIntegrations } from "@/hooks/use-integrations";
import { useAuthStore } from "@/store/auth-store";
import { useThemeStore } from "@/store/theme-store";

export function AppShell() {
  const initAuth = useAuthStore((state) => state.init);
  const initTheme = useThemeStore((state) => state.initTheme);
  const { pathname } = useLocation();

  useEffect(() => {
    initTheme();
  }, [initTheme]);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useIntegrations();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
      <BottomNav />
      <AuthDialog />
    </div>
  );
}
