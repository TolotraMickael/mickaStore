import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BarChart3,
  ClipboardList,
  ExternalLink,
  LayoutGrid,
  Settings,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuthStore } from "@/store/auth-store";
import { useThemeStore } from "@/store/theme-store";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/admin", label: "Commandes", icon: ClipboardList, end: true },
  { to: "/admin/catalogue", label: "Catalogue", icon: LayoutGrid, end: false },
  { to: "/admin/clients", label: "Clients", icon: Users, end: false },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart3, end: false },
  {
    to: "/admin/configuration",
    label: "Configuration",
    icon: Settings,
    end: false,
  },
] as const;

const navClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "relative inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
    isActive
      ? "text-[var(--brand-rose)] after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-[var(--brand-rose)]"
      : "text-[var(--admin-text-muted)] hover:bg-[var(--admin-hover)] hover:text-[var(--admin-text)]",
  );

export function AdminShell() {
  const initAuth = useAuthStore((state) => state.init);
  const initTheme = useThemeStore((state) => state.initTheme);
  const { pathname } = useLocation();

  useEffect(() => {
    initTheme();
  }, [initTheme]);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return (
    <div className="admin-scope min-h-dvh bg-[var(--admin-bg)] text-[var(--admin-text)]">
      <header className="sticky top-0 z-40 border-b border-[var(--admin-border)] bg-[var(--admin-bg)]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            to="/admin"
            className="flex items-center gap-3 rounded-md focus-ring"
            aria-label="MickaStore Administration"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-brand-gradient text-[var(--brand-on-solid)] shadow-card">
              <Zap className="size-5" fill="currentColor" />
            </span>
            <div className="leading-tight">
              <p className="text-base font-extrabold tracking-tight">
                Micka<span className="text-gradient">Store</span>
              </p>
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--admin-text-muted)]">
                <ShieldCheck className="size-3" /> Administration
                <span className="rounded-full border border-[var(--admin-border-strong)] bg-[var(--admin-surface-alt)] px-1.5 py-0.5 text-[9px] font-bold text-[var(--admin-text-muted)]">
                  v2.4
                </span>
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-0.5 lg:flex">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/"
              className="ml-2 inline-flex items-center gap-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 py-2 text-sm font-semibold text-[var(--admin-text-muted)] transition-colors hover:text-[var(--admin-text)]"
            >
              Voir le site <ExternalLink className="size-3.5" />
            </Link>
            <div className="ml-1">
              <ThemeToggle />
            </div>
          </nav>

          <div className="flex items-center gap-2">
            <div className="lg:hidden">
              <ThemeToggle />
            </div>
            <Link
              to="/"
              aria-label="Voir le site"
              className="grid size-9 place-items-center rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text-muted)] lg:hidden"
            >
              <ExternalLink className="size-4" />
            </Link>
            <span className="rounded-full border border-[var(--brand-rose)]/30 bg-[var(--brand-rose)]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--brand-rose)] lg:hidden">
              Admin
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] px-4 pb-28 pt-6 sm:px-6 sm:pb-10 sm:pt-8">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--admin-border)] bg-[var(--admin-input)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="grid grid-cols-5">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "flex flex-col items-center gap-1 px-1 py-3 text-center text-[10px] font-semibold leading-tight",
                    isActive ? "text-[var(--brand-rose)]" : "text-[var(--admin-text-muted)]",
                  )
                }
              >
                <Icon className="size-5" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
