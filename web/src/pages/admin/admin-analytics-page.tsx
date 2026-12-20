import { useMemo, useState } from "react";
import {
  BadgeCheck,
  Clock,
  Download,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";
import { AdminKpi, AdminNotice, AdminPanel } from "@/components/admin/admin-ui";
import { useAdminOrders } from "@/hooks/use-orders";
import { usePageMeta } from "@/hooks/use-page-meta";
import { formatAr, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import type { Order } from "@/types/orders";

type Range = "7d" | "30d" | "month" | "all";

interface Point {
  label: string;
  value: number;
  orders: number;
}

interface Ranked {
  label: string;
  percent: number;
  amountAr: number;
  extra?: string;
}

const RANGES: { id: Range; label: string }[] = [
  { id: "7d", label: "7 jours" },
  { id: "30d", label: "30 jours" },
  { id: "month", label: "Ce mois" },
  { id: "all", label: "Tout" },
];

const BASE_SERIES = [
  310_000, 410_000, 365_000, 520_000, 480_000, 610_000, 575_000, 690_000,
  640_000, 720_000, 680_000, 805_000, 760_000, 845_000, 790_000, 910_000,
  860_000, 945_000, 875_000, 1_020_000, 960_000, 1_080_000, 1_010_000,
  1_150_000, 1_070_000, 1_210_000, 1_140_000, 645_000, 880_000, 1_305_000,
];

const PAYMENTS = [
  { label: "MVola", percent: 68, amountAr: 10_098_000, color: "var(--brand-orange)" },
  { label: "Orange Money", percent: 24, amountAr: 3_564_000, color: "var(--brand-rose)" },
  { label: "Airtel Money", percent: 8, amountAr: 1_188_000, color: "var(--brand-purple)" },
];

const TOP_GAMES: Ranked[] = [
  { label: "Free Fire", percent: 52, amountAr: 7_722_000 },
  { label: "Mobile Legends", percent: 21, amountAr: 3_118_500 },
  { label: "PUBG Mobile", percent: 14, amountAr: 2_079_000 },
  { label: "Google Play", percent: 8, amountAr: 1_188_000 },
  { label: "Steam", percent: 5, amountAr: 742_500 },
];

const TOP_PACKS: Ranked[] = [
  {
    label: "110 Diamants - Free Fire",
    percent: 100,
    amountAr: 1_562_000,
    extra: "142 ventes",
  },
  {
    label: "Weekly Membership - Free Fire",
    percent: 88,
    amountAr: 1_764_000,
    extra: "98 ventes",
  },
  {
    label: "284 Diamants - Mobile Legends",
    percent: 74,
    amountAr: 1_408_000,
    extra: "64 ventes",
  },
  {
    label: "325 UC - PUBG Mobile",
    percent: 61,
    amountAr: 1_485_000,
    extra: "45 ventes",
  },
  {
    label: "Carte Steam 10$ - Steam",
    percent: 48,
    amountAr: 1_705_000,
    extra: "31 ventes",
  },
];

function inRange(order: Order, range: Range): boolean {
  if (range === "all") return true;
  const now = Date.now();
  const day = 86_400_000;
  if (range === "month") {
    const date = new Date(order.createdAt);
    const today = new Date(now);
    return (
      date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear()
    );
  }
  return order.createdAt >= now - (range === "7d" ? 7 : 30) * day;
}

function buildSeries(orders: Order[], range: Range): Point[] {
  const filtered = orders.filter((order) => inRange(order, range));
  const count = range === "7d" ? 7 : range === "all" ? 12 : 30;
  const today = new Date();

  if (filtered.length > 0) {
    const buckets = Array.from({ length: count }, (_, index) => ({
      label:
        range === "all"
          ? new Date(today.getFullYear(), today.getMonth() - (count - 1 - index), 1).toLocaleDateString("fr-MG", {
              month: "short",
            })
          : new Date(today.getTime() - (count - 1 - index) * 86_400_000).toLocaleDateString(
              "fr-MG",
              { day: "2-digit", month: "short" },
            ),
      value: 0,
      orders: 0,
    }));
    for (const order of filtered) {
      const index =
        range === "all"
          ? 11 -
            (today.getFullYear() - new Date(order.createdAt).getFullYear()) * 12 -
            (today.getMonth() - new Date(order.createdAt).getMonth())
          : count - 1 - Math.floor((today.getTime() - order.createdAt) / 86_400_000);
      if (index < 0 || index >= count) continue;
      buckets[index].value += order.totalAr;
      buckets[index].orders += 1;
    }
    return buckets;
  }

  const scale =
    range === "7d" ? 0.3 : range === "month" ? 0.92 : range === "all" ? 2.1 : 1;
  const source = range === "all" ? BASE_SERIES.slice(0, 12) : BASE_SERIES.slice(0, count);
  return source.map((value, index) => ({
    label:
      range === "all"
        ? new Date(today.getFullYear(), today.getMonth() - (count - 1 - index), 1).toLocaleDateString(
            "fr-MG",
            { month: "short" },
          )
        : `${String(index + 1).padStart(2, "0")} Déc`,
    value: Math.round(value * scale),
    orders: Math.max(3, Math.round(value / 28_000)),
  }));
}

function smoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] ?? points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] ?? p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return path;
}

function RevenueChart({ series }: { series: Point[] }) {
  const [active, setActive] = useState(Math.max(0, series.length - 8));
  const max = Math.max(1, ...series.map((point) => point.value));
  const points = series.map((point, index) => ({
    x: series.length === 1 ? 300 : (index / (series.length - 1)) * 600,
    y: 200 - (point.value / max) * 160,
  }));
  const line = smoothPath(points);
  const area = `${line} L 600 210 L 0 210 Z`;
  const current = Math.min(active, series.length - 1);
  const point = points[current];
  const datum = series[current];
  const labelStep = Math.max(1, Math.ceil(series.length / 6));

  return (
    <div className="relative pt-2">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-[var(--admin-text)]">
            Évolution du Chiffre d'Affaires (Ar)
          </h2>
          <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
            Revenus quotidiens • Total: {formatAr(series.reduce((sum, item) => sum + item.value, 0))}
          </p>
        </div>
        <span className="hidden items-center gap-1.5 text-[11px] text-[var(--admin-text-muted)] sm:inline-flex">
          <span className="size-2 rounded-full bg-brand-gradient" /> Revenus
        </span>
      </div>

      <div className="relative h-56 w-full sm:h-64">
        <svg
          viewBox="0 0 600 220"
          preserveAspectRatio="none"
          className="size-full overflow-visible"
          role="img"
          aria-label="Graphique du chiffre d'affaires"
          onMouseMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const ratio = Math.min(
              1,
              Math.max(0, (event.clientX - rect.left) / rect.width),
            );
            setActive(Math.round(ratio * (series.length - 1)));
          }}
          onMouseLeave={() => setActive(Math.max(0, series.length - 8))}
        >
          <defs>
            <linearGradient id="adminRevenueLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--brand-purple)" />
              <stop offset="50%" stopColor="var(--brand-rose)" />
              <stop offset="100%" stopColor="var(--brand-orange)" />
            </linearGradient>
            <linearGradient id="adminRevenueArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand-rose)" stopOpacity="0.35" />
              <stop offset="100%" stopColor="var(--brand-purple)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[40, 90, 140, 190].map((y) => (
            <line
              key={y}
              x1="0"
              x2="600"
              y1={y}
              y2={y}
              stroke="var(--admin-border-strong)"
              strokeWidth="0.7"
              strokeDasharray="4 6"
            />
          ))}
          <path d={area} fill="url(#adminRevenueArea)" />
          <path
            d={line}
            fill="none"
            stroke="url(#adminRevenueLine)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {point ? (
            <>
              <line
                x1={point.x}
                x2={point.x}
                y1={point.y}
                y2="210"
                stroke="var(--brand-rose)"
                strokeOpacity="0.35"
                strokeDasharray="3 4"
              />
              <circle
                cx={point.x}
                cy={point.y}
                r="6"
                fill="var(--brand-rose)"
                fillOpacity="0.2"
              />
              <circle
                cx={point.x}
                cy={point.y}
                r="3.5"
                fill="var(--admin-surface)"
                stroke="var(--brand-rose)"
                strokeWidth="2"
              />
            </>
          ) : null}
        </svg>
        {datum && point ? (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface-alt)] px-2.5 py-1.5 text-[10px] shadow-lg"
            style={{
              left: `${Math.min(88, Math.max(12, (point.x / 600) * 100))}%`,
              top: `${Math.max(18, (point.y / 220) * 100)}%`,
            }}
          >
            <p className="whitespace-nowrap font-bold text-[var(--admin-text)]">
              {datum.label} : {formatAr(datum.value)}
            </p>
            <p className="text-[var(--admin-text-muted)]">{datum.orders} commandes</p>
          </div>
        ) : null}
      </div>

      <div className="mt-1 flex justify-between gap-1 text-[10px] text-[var(--admin-text-faint)]">
        {series.map((item, index) =>
          index % labelStep === 0 || index === series.length - 1 ? (
            <span key={`${item.label}-${index}`} className="truncate">
              {item.label}
            </span>
          ) : null,
        )}
      </div>
    </div>
  );
}

function Donut() {
  const stops = PAYMENTS.map((item, index) => {
    const start = PAYMENTS.slice(0, index).reduce((sum, p) => sum + p.percent, 0);
    return `${item.color} ${start}% ${start + item.percent}%`;
  }).join(", ");

  return (
    <AdminPanel className="p-5">
      <h2 className="text-sm font-bold text-[var(--admin-text)]">Répartition par Paiement</h2>
      <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">Méthodes utilisées sur la période</p>
      <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row xl:flex-col">
        <div
          className="relative size-36 shrink-0 rounded-full shadow-[var(--shadow-brand-lg)]"
          style={{ background: `conic-gradient(${stops})` }}
        >
          <div className="absolute inset-[18px] grid place-items-center rounded-full bg-[var(--admin-surface)]">
            <div className="text-center">
              <p className="text-lg font-extrabold text-[var(--admin-text)]">100%</p>
              <p className="text-[10px] text-[var(--admin-text-muted)]">des paiements</p>
            </div>
          </div>
        </div>
        <div className="w-full space-y-2.5">
          {PAYMENTS.map((item) => (
            <div key={item.label} className="flex items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="min-w-0 flex-1 truncate text-xs text-[var(--admin-text-secondary)]">
                {item.label} <span className="text-[var(--admin-text-muted)]">{item.percent}%</span>
              </span>
              <span className="shrink-0 text-xs font-bold text-[var(--admin-text)]">
                {formatAr(item.amountAr)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </AdminPanel>
  );
}

function exportReport(range: Range, series: Point[], revenue: number) {
  const rows: string[][] = [
    ["Rapport MickaStore Analytics"],
    ["Période", RANGES.find((item) => item.id === range)?.label ?? range],
    ["Chiffre d'affaires", String(revenue)],
    [],
    ["Date", "Montant Ar", "Commandes"],
    ...series.map((point) => [point.label, String(point.value), String(point.orders)]),
  ];
  const csv = `\uFEFF${rows
    .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(";"))
    .join("\n")}`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `mickastore-analytics-${range}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function AdminAnalyticsPage() {
  usePageMeta({
    title: "Administration - Analytics",
    description:
      "Suivi des ventes, jeux rentables et méthodes de paiement MickaStore.",
    canonicalPath: "/admin/analytics",
    noindex: true,
  });

  const profile = useAuthStore((state) => state.profile);
  const isAdmin = profile?.role === "admin";
  const ordersQuery = useAdminOrders(isAdmin);
  const [range, setRange] = useState<Range>("30d");

  const orders = ordersQuery.data ?? [];
  const hasRealData = orders.length > 0;
  const series = useMemo(() => buildSeries(orders, range), [orders, range]);
  const revenue = hasRealData
    ? orders.filter((order) => inRange(order, range) && order.status === "delivered")
        .reduce((sum, order) => sum + order.totalAr, 0)
    : series.reduce((sum, point) => sum + point.value, 0);
  const profit = Math.round(revenue * 0.18);
  const validated = hasRealData
    ? orders.filter((order) => inRange(order, range) && order.status === "delivered")
        .length
    : Math.round(revenue / 30_800);
  const delta = range === "7d" ? "+11.2%" : range === "all" ? "+24.6%" : "+18.4%";
  const delay = hasRealData
    ? "-"
    : range === "7d"
      ? "3 min 25s"
      : "3 min 40s";

  const games: Ranked[] = useMemo(() => {
    if (!hasRealData) return TOP_GAMES;
    const totals = new Map<string, number>();
    for (const order of orders) {
      if (order.status !== "delivered") continue;
      for (const item of order.items) {
        totals.set(
          item.gameName,
          (totals.get(item.gameName) ?? 0) + item.priceAr * item.quantity,
        );
      }
    }
    const rows = [...totals.entries()]
      .map(([label, amountAr]) => ({ label, amountAr, percent: 0 }))
      .sort((a, b) => b.amountAr - a.amountAr)
      .slice(0, 5);
    const max = Math.max(1, ...rows.map((row) => row.amountAr));
    return rows.map((row) => ({ ...row, percent: Math.round((row.amountAr / max) * 100) }));
  }, [hasRealData, orders]);

  const packs: Ranked[] = useMemo(() => {
    if (!hasRealData) return TOP_PACKS;
    const totals = new Map<string, { amountAr: number; sales: number }>();
    for (const order of orders) {
      if (order.status !== "delivered") continue;
      for (const item of order.items) {
        const label = `${item.productName} - ${item.gameName}`;
        const current = totals.get(label) ?? { amountAr: 0, sales: 0 };
        current.amountAr += item.priceAr * item.quantity;
        current.sales += item.quantity;
        totals.set(label, current);
      }
    }
    const rows = [...totals.entries()]
      .map(([label, value]) => ({ label, ...value }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5);
    const max = Math.max(1, ...rows.map((row) => row.sales));
    return rows.map((row) => ({
      label: row.label,
      amountAr: row.amountAr,
      extra: `${row.sales} ventes`,
      percent: Math.round((row.sales / max) * 100),
    }));
  }, [hasRealData, orders]);

  if (!isAdmin) {
    return (
      <AdminNotice
        title="Accès refusé"
        message="Cette page est réservée aux comptes administrateurs."
      />
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--admin-text)] sm:text-2xl">
              Analytics &amp; Revenus
            </h1>
            {!hasRealData ? (
              <span className="rounded-full border border-[var(--admin-border-strong)] bg-[var(--admin-surface-alt)] px-2 py-0.5 text-[10px] font-semibold text-[var(--admin-text-muted)]">
                Aperçu
              </span>
            ) : null}
          </div>
          <p className="mt-1 max-w-2xl text-sm text-[var(--admin-text-muted)]">
            Suivez la croissance des ventes, les jeux les plus rentables et les
            méthodes de paiement.
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="no-scrollbar flex flex-1 gap-1 overflow-x-auto rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] p-1 sm:flex-none">
            {RANGES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRange(item.id)}
                className={cn(
                  "shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                  range === item.id
                    ? "admin-gradient text-[var(--brand-on-solid)] shadow-[var(--shadow-brand)]"
                    : "text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => exportReport(range, series, revenue)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 text-sm font-semibold text-[var(--admin-text-secondary)] transition-colors hover:text-[var(--admin-text)]"
          >
            <Download className="size-4" /> Exporter
          </button>
        </div>
      </header>

      <div className="grid gap-3 [grid-template-columns:repeat(2,minmax(0,1fr))] sm:grid-cols-2 xl:grid-cols-4">
        <AdminKpi
          label={`Chiffre d'affaires (${RANGES.find((item) => item.id === range)?.label})`}
          value={formatAr(revenue)}
          hint={`${delta} vs période précédente`}
          icon={<Wallet className="size-5" />}
          tone="rose"
        />
        <AdminKpi
          label="Bénéfice net estimé"
          value={formatAr(profit)}
          hint="+15.3% vs période précédente"
          icon={<TrendingUp className="size-5" />}
          tone="emerald"
        />
        <AdminKpi
          label="Commandes validées"
          value={formatNumber(validated)}
          hint="+9.1% vs période précédente"
          icon={<BadgeCheck className="size-5" />}
          tone="amber"
        />
        <AdminKpi
          label="Délai moyen livraison"
          value={delay}
          hint="-25s vs période précédente"
          icon={delay === "-" ? <Clock className="size-5" /> : <Zap className="size-5" />}
          tone="sky"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.85fr)_minmax(300px,1fr)]">
        <AdminPanel className="p-5">
          <RevenueChart series={series} />
        </AdminPanel>
        <Donut />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <AdminPanel className="p-5">
          <h2 className="text-sm font-bold text-[var(--admin-text)]">Top Jeux &amp; Cartes Cadeaux</h2>
          <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
            Répartition du chiffre d'affaires par produit
          </p>
          <div className="mt-5 space-y-4">
            {games.length ? (
              games.map((game, index) => (
                <div key={game.label}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                    <span className="truncate font-semibold text-[var(--admin-text-secondary)]">
                      {index + 1}. {game.label}
                    </span>
                    <span className="shrink-0 text-[var(--admin-text-muted)]">
                      {game.percent}% • {formatAr(game.amountAr)}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[var(--admin-border)]">
                    <div
                      className="admin-gradient h-full rounded-full"
                      style={{ width: `${Math.max(4, game.percent)}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-[var(--admin-text-faint)]">Aucune donnée sur cette période.</p>
            )}
          </div>
        </AdminPanel>

        <AdminPanel className="p-5">
          <h2 className="text-sm font-bold text-[var(--admin-text)]">Top Packs Vendus</h2>
          <p className="mt-0.5 text-[11px] text-[var(--admin-text-muted)]">
            Les packs les plus commandés
          </p>
          <div className="mt-4 divide-y divide-[var(--admin-border)]">
            {packs.length ? (
              packs.map((pack, index) => (
                <div
                  key={`${pack.label}-${index}`}
                  className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface-alt)] text-[11px] font-bold text-[var(--admin-text-muted)]">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[var(--admin-text-secondary)]">{pack.label}</p>
                    <p className="text-[11px] text-[var(--admin-text-muted)]">
                      {pack.extra ?? `${pack.percent}% du total`} • {formatAr(pack.amountAr)} total
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="py-4 text-sm text-[var(--admin-text-faint)]">Aucune donnée sur cette période.</p>
            )}
          </div>
        </AdminPanel>
      </div>
    </div>
  );
}
