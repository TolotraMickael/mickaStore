import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  Search,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import {
  AdminField,
  AdminKpi,
  AdminNotice,
  AdminPanel,
} from "@/components/admin/admin-ui";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAdminOrders } from "@/hooks/use-orders";
import { usePageMeta } from "@/hooks/use-page-meta";
import { formatAr, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import {
  ORDER_STATUS_LABELS,
  type Order,
  type OrderStatus,
} from "@/types/orders";

type ClientFilter = "all" | "vip" | "active" | "blocked";
type ClientStatus = "vip" | "active" | "blocked" | "client";

interface ClientUid {
  label: string;
  value: string;
}

interface ClientOrder {
  reference: string;
  label: string;
  amountAr: number;
  status: OrderStatus;
}

interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  orders: number;
  spentAr: number;
  status: ClientStatus;
  joinedAt: string;
  uids: ClientUid[];
  recentOrders: ClientOrder[];
  method: string;
}

const FILTERS: { id: ClientFilter; label: string }[] = [
  { id: "all", label: "Tous" },
  { id: "vip", label: "VIP" },
  { id: "active", label: "Actifs" },
  { id: "blocked", label: "Bloqués" },
];

const STATUS_META: Record<
  ClientStatus,
  { label: string; className: string }
> = {
  vip: {
    label: "VIP",
    className: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  active: {
    label: "Actif",
    className: "border-emerald-500/25 bg-emerald-500/10 text-emerald-400",
  },
  blocked: {
    label: "Bloqué",
    className: "border-red-500/25 bg-red-500/10 text-red-400",
  },
  client: {
    label: "Client",
    className: "border-[var(--admin-border-strong)] bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]",
  },
};

const ORDER_TONE: Record<OrderStatus, string> = {
  pending: "text-amber-400",
  processing: "text-sky-400",
  delivered: "text-emerald-400",
  rejected: "text-amber-400",
  refunded: "text-red-400",
};

const DEMO_CLIENTS: Client[] = [
  {
    id: "demo-rj",
    name: "Rakoto Jean",
    email: "rakoto.jean@gmail.com",
    phone: "034 12 345 67",
    orders: 24,
    spentAr: 680_000,
    status: "vip",
    joinedAt: "14 fév. 2024",
    uids: [
      { label: "Free Fire", value: "284910482" },
      { label: "PUBG", value: "5128492041" },
      { label: "Mobile Legends", value: "84920194" },
    ],
    recentOrders: [
      {
        reference: "#MS-8492",
        label: "Top-up Free Fire 110 diamants",
        amountAr: 11_000,
        status: "delivered",
      },
      {
        reference: "#MS-8410",
        label: "Steam Wallet 10$",
        amountAr: 55_000,
        status: "delivered",
      },
      {
        reference: "#MS-8356",
        label: "Weekly Membership FF",
        amountAr: 18_000,
        status: "delivered",
      },
    ],
    method: "MVola (034 12 345 67)",
  },
  {
    id: "demo-as",
    name: "Andrianina Solo",
    email: "solo.andria@gmail.com",
    phone: "032 55 891 02",
    orders: 11,
    spentAr: 245_000,
    status: "active",
    joinedAt: "03 mai 2024",
    uids: [{ label: "Free Fire", value: "381902773" }],
    recentOrders: [
      {
        reference: "#MS-8471",
        label: "Top-up Free Fire 53 diamants",
        amountAr: 6_000,
        status: "delivered",
      },
    ],
    method: "Orange Money (032 55 891 02)",
  },
  {
    id: "demo-fh",
    name: "Faly Heriniaina",
    email: "faly.heri@gmail.com",
    phone: "034 88 123 45",
    orders: 7,
    spentAr: 190_000,
    status: "active",
    joinedAt: "21 juil. 2024",
    uids: [{ label: "Mobile Legends", value: "220194877" }],
    recentOrders: [
      {
        reference: "#MS-8320",
        label: "284 Diamants - Mobile Legends",
        amountAr: 15_000,
        status: "delivered",
      },
    ],
    method: "MVola (034 88 123 45)",
  },
  {
    id: "demo-rt",
    name: "Raoelison Tojo",
    email: "tojo.raoel@gmail.com",
    phone: "038 41 234 56",
    orders: 2,
    spentAr: 22_000,
    status: "blocked",
    joinedAt: "09 sept. 2024",
    uids: [{ label: "PUBG", value: "901238451" }],
    recentOrders: [
      {
        reference: "#MS-8102",
        label: "325 UC - PUBG Mobile",
        amountAr: 22_000,
        status: "refunded",
      },
    ],
    method: "Airtel Money (038 41 234 56)",
  },
  {
    id: "demo-kn",
    name: "Koloina Nantenaina",
    email: "koloina.n@gmail.com",
    phone: "033 14 789 23",
    orders: 15,
    spentAr: 385_000,
    status: "active",
    joinedAt: "28 nov. 2024",
    uids: [{ label: "Free Fire", value: "772819304" }],
    recentOrders: [
      {
        reference: "#MS-8460",
        label: "Weekly Membership FF",
        amountAr: 18_000,
        status: "delivered",
      },
    ],
    method: "MVola (033 14 789 23)",
  },
];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatPhoneForWa(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("261") ? digits : `261${digits.slice(-9)}`;
}

function statusFromSpend(spentAr: number): ClientStatus {
  return spentAr >= 500_000 ? "vip" : "active";
}

function deriveClients(orders: Order[]): Client[] {
  const byClient = new Map<string, Client>();
  const sorted = [...orders].sort((a, b) => b.createdAt - a.createdAt);

  for (const order of sorted) {
    const key = order.userId || order.userEmail || order.userPhone || order.id;
    const name =
      order.userEmail?.split("@")[0]?.replace(/[._-]+/g, " ") || "Client MickaStore";
    const client: Client = byClient.get(key) ?? {
      id: key,
      name: name.replace(/\b\w/g, (char) => char.toUpperCase()),
      email: order.userEmail ?? "-",
      phone: order.userPhone ?? order.senderPhone ?? "-",
      orders: 0,
      spentAr: 0,
      status: "active",
      joinedAt: new Date(order.createdAt).toLocaleDateString("fr-MG", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      uids: [],
      recentOrders: [],
      method: order.operator,
    };

    client.orders += 1;
    if (order.status === "delivered") client.spentAr += order.totalAr;
    client.status = statusFromSpend(client.spentAr);

    const uids: ClientUid[] = [];
    for (const item of order.items) {
      for (const [field, value] of Object.entries(item.playerFields ?? {})) {
        if (!value) continue;
        uids.push({
          label: item.gameName || field,
          value,
        });
      }
    }
    const known = new Set(client.uids.map((uid) => `${uid.label}:${uid.value}`));
    for (const uid of uids) {
      const keyUid = `${uid.label}:${uid.value}`;
      if (known.has(keyUid)) continue;
      known.add(keyUid);
      client.uids.push(uid);
    }

    if (client.recentOrders.length < 3) {
      client.recentOrders.push({
        reference: order.reference,
        label: order.items[0]?.productName ?? "Commande MickaStore",
        amountAr: order.totalAr,
        status: order.status,
      });
    }

    byClient.set(key, client);
  }

  return [...byClient.values()].sort((a, b) => b.spentAr - a.spentAr);
}

function StatusPill({ status }: { status: ClientStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide",
        meta.className,
      )}
    >
      {meta.label}
    </span>
  );
}

function Avatar({
  name,
  selected,
  blocked,
}: {
  name: string;
  selected: boolean;
  blocked: boolean;
}) {
  return (
    <span
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full border text-xs font-extrabold text-[var(--admin-text)]",
        blocked
          ? "border-red-500/30 bg-red-500/10 text-red-300"
          : selected
            ? "border-transparent bg-brand-gradient shadow-[var(--shadow-brand)]"
            : "border-[var(--admin-border-strong)] bg-[var(--admin-surface-alt)] text-[var(--admin-text-secondary)]",
      )}
    >
      {initials(name)}
    </span>
  );
}

function CopyPill({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Presque tous les navigateurs bloquent le presse-papiers hors HTTPS.
    }
  };
  return (
    <button
      type="button"
      onClick={() => void copy()}
      title={`Copier ${value}`}
      className="inline-flex max-w-full items-center gap-2 rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-input)] px-2.5 py-1.5 text-left font-mono text-[11px] text-[var(--admin-text-secondary)] transition-colors hover:border-[var(--brand-rose)]/40"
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

function exportClientsCsv(clients: Client[]) {
  const rows = [
    ["Nom", "Email", "Téléphone", "Commandes", "Total dépensé", "Statut", "Méthode"],
    ...clients.map((client) => [
      client.name,
      client.email,
      client.phone,
      String(client.orders),
      String(client.spentAr),
      STATUS_META[client.status].label,
      client.method,
    ]),
  ];
  const csv = `\uFEFF${rows
    .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(";"))
    .join("\n")}`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "mickastore-clients.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function AdminClientsPage() {
  usePageMeta({
    title: "Administration - Clients",
    description:
      "Historique d'achats, UID favoris et gestion des comptes joueurs MickaStore.",
    canonicalPath: "/admin/clients",
    noindex: true,
  });

  const profile = useAuthStore((state) => state.profile);
  const isAdmin = profile?.role === "admin";
  const ordersQuery = useAdminOrders(isAdmin);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<ClientFilter>("all");
  const [blockedIds, setBlockedIds] = useState<string[]>([]);
  const [addedClients, setAddedClients] = useState<Client[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const realClients = useMemo(
    () => deriveClients(ordersQuery.data ?? []),
    [ordersQuery.data],
  );
  const clients = useMemo(() => {
    const base = realClients.length > 0 ? realClients : DEMO_CLIENTS;
    const withAdded = [...addedClients, ...base];
    return withAdded.map((client) =>
      blockedIds.includes(client.id) ? { ...client, status: "blocked" as const } : client,
    );
  }, [realClients, addedClients, blockedIds]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return clients.filter((client) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "blocked" && client.status === "blocked") ||
        (filter === "vip" && client.status === "vip") ||
        (filter === "active" && client.status !== "blocked");
      const matchesSearch =
        !needle ||
        [client.name, client.email, client.phone, ...client.uids.map((uid) => uid.value)]
          .join(" ")
          .toLowerCase()
          .includes(needle);
      return matchesFilter && matchesSearch;
    });
  }, [clients, filter, search]);

  const [selectedId, setSelectedId] = useState(DEMO_CLIENTS[0].id);
  useEffect(() => {
    if (visible.length === 0) return;
    if (!visible.some((client) => client.id === selectedId)) {
      setSelectedId(visible[0].id);
    }
  }, [visible, selectedId]);

  const selected = visible.find((client) => client.id === selectedId) ?? visible[0];
  const totalActive = clients.filter(
    (client) => client.status !== "blocked",
  ).length;
  const averageBasket = clients.length
    ? Math.round(clients.reduce((sum, client) => sum + client.spentAr, 0) / clients.length / 10)
    : 0;

  if (!isAdmin) {
    return (
      <AdminNotice
        title="Accès refusé"
        message="Cette page est réservée aux comptes administrateurs."
      />
    );
  }

  const addClient = () => {
    const name = newName.trim();
    if (!name) return;
    const client: Client = {
      id: `local-${Date.now()}`,
      name,
      email: newEmail.trim() || "-",
      phone: newPhone.trim() || "-",
      orders: 0,
      spentAr: 0,
      status: "client",
      joinedAt: new Date().toLocaleDateString("fr-MG", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      uids: [],
      recentOrders: [],
      method: "-",
    };
    setAddedClients((current) => [client, ...current]);
    setSelectedId(client.id);
    setNewName("");
    setNewEmail("");
    setNewPhone("");
    setAddOpen(false);
    setNotice("Client ajouté à cette session.");
  };

  const toggleBlocked = (client: Client) => {
    const blocking = client.status !== "blocked";
    setBlockedIds((current) =>
      blocking
        ? [...new Set([...current, client.id])]
        : current.filter((id) => id !== client.id),
    );
    setNotice(
      blocking
        ? `${client.name} est marqué comme bloqué.`
        : `${client.name} est réactivé.`,
    );
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--admin-text)] sm:text-2xl">
            Clients
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--admin-text-muted)]">
            Consultez l'historique d'achats, les UID favoris et gérez les comptes
            joueurs.
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <button
            type="button"
            onClick={() => exportClientsCsv(clients)}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] px-4 text-sm font-semibold text-[var(--admin-text-secondary)] transition-colors hover:text-[var(--admin-text)] sm:flex-none"
          >
            <Download className="size-4" /> Exporter CSV
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="admin-gradient inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg px-4 text-sm font-bold text-[var(--brand-on-solid)] shadow-[var(--shadow-brand-lg)] transition-all hover:brightness-105 active:scale-[0.98] sm:flex-none"
          >
            <Plus className="size-4" /> Ajouter un client
          </button>
        </div>
      </header>

      {notice ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-emerald-400/70 transition-colors hover:text-emerald-200"
          >
            <Check className="size-4" />
          </button>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <AdminKpi
          label="Total clients"
          value={formatNumber(clients.length)}
          hint="Comptes visibles dans l'administration"
          icon={<Users className="size-5" />}
          tone="rose"
        />
        <AdminKpi
          label="Clients actifs"
          value={formatNumber(totalActive)}
          hint="Comptes non bloqués"
          icon={<UserCheck className="size-5" />}
          tone="emerald"
        />
        <AdminKpi
          label="Dépense moyenne"
          value={formatAr(averageBasket * 10)}
          hint="Par client, toutes commandes confondues"
          icon={<Wallet className="size-5" />}
          tone="amber"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.85fr)_minmax(320px,1fr)]">
        <AdminPanel className="overflow-hidden">
          <div className="space-y-3 border-b border-[var(--admin-border)] p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--admin-text-muted)]" />
              <input
                className="admin-input pl-9"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher par nom, email, téléphone ou UID..."
                aria-label="Rechercher un client"
              />
            </div>
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5">
              {FILTERS.map((item) => {
                const count =
                  item.id === "all"
                    ? clients.length
                    : clients.filter((client) => {
                        if (item.id === "blocked") return client.status === "blocked";
                        if (item.id === "vip") return client.status === "vip";
                        return client.status !== "blocked";
                      }).length;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilter(item.id)}
                    className={cn(
                      "admin-chip shrink-0",
                      filter === item.id && "admin-chip-active",
                    )}
                  >
                    {item.label} ({formatNumber(count)})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[11px] uppercase tracking-wide text-[var(--admin-text-muted)]">
                  <th className="px-5 py-3 font-semibold">Client</th>
                  <th className="px-3 py-3 font-semibold">Téléphone</th>
                  <th className="px-3 py-3 font-semibold">Commandes</th>
                  <th className="px-3 py-3 font-semibold">Total</th>
                  <th className="px-3 py-3 font-semibold">Statut</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {visible.map((client) => {
                  const active = selected?.id === client.id;
                  return (
                    <tr
                      key={client.id}
                      onClick={() => setSelectedId(client.id)}
                      className={cn(
                        "cursor-pointer border-b border-[var(--admin-border)] transition-colors last:border-0",
                        active ? "bg-[var(--brand-rose)]/10" : "hover:bg-[var(--admin-hover)]",
                      )}
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={client.name}
                            selected={active}
                            blocked={client.status === "blocked"}
                          />
                          <div className="min-w-0">
                            <p className="truncate font-bold text-[var(--admin-text)]">{client.name}</p>
                            <p className="truncate text-xs text-[var(--admin-text-muted)]">{client.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-[var(--admin-text-muted)]">
                        {client.phone}
                      </td>
                      <td className="px-3 py-3 text-[var(--admin-text-secondary)]">{client.orders}</td>
                      <td className="px-3 py-3 font-bold text-[var(--admin-text)]">
                        {formatAr(client.spentAr)}
                      </td>
                      <td className="px-3 py-3">
                        <StatusPill status={client.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedId(client.id);
                          }}
                          className="rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--admin-text-secondary)] transition-colors hover:border-[var(--brand-rose)]/40 hover:text-[var(--admin-text)]"
                        >
                          Voir
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {visible.length === 0 ? (
              <p className="p-8 text-center text-sm text-[var(--admin-text-muted)]">Aucun client trouvé.</p>
            ) : null}
          </div>

          <div className="space-y-2 p-3 lg:hidden">
            {visible.map((client) => {
              const active = selected?.id === client.id;
              return (
                <button
                  key={client.id}
                  type="button"
                  onClick={() => setSelectedId(client.id)}
                  className={cn(
                    "flex w-full rounded-xl text-left transition-all",
                    active
                      ? "bg-brand-gradient p-[1.5px] shadow-[var(--shadow-brand-lg)]"
                      : "border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]",
                  )}
                >
                  <span
                    className={cn(
                      "flex w-full items-center gap-3 rounded-[10px] p-3",
                      active && "bg-[var(--admin-surface)]",
                    )}
                  >
                    <Avatar
                      name={client.name}
                      selected={active}
                      blocked={client.status === "blocked"}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold text-[var(--admin-text)]">
                          {client.name}
                        </span>
                        <StatusPill status={client.status} />
                      </span>
                      <span className="mt-0.5 block truncate font-mono text-[11px] text-[var(--admin-text-muted)]">
                        {client.phone} · {client.orders} cmd · {formatAr(client.spentAr)}
                      </span>
                    </span>
                  </span>
                </button>
              );
            })}
            {visible.length === 0 ? (
              <p className="p-6 text-center text-sm text-[var(--admin-text-muted)]">Aucun client trouvé.</p>
            ) : null}
          </div>
        </AdminPanel>

        {selected ? (
          <AdminPanel className="h-fit overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--admin-border)] px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-[var(--admin-text)]">Fiche Client</h2>
                <p className="text-xs text-[var(--admin-text-muted)]">Inscrit le {selected.joinedAt}</p>
              </div>
              <StatusPill status={selected.status} />
            </div>
            <div className="space-y-5 p-5">
              <div className="flex items-center gap-3">
                <Avatar
                  name={selected.name}
                  selected={false}
                  blocked={selected.status === "blocked"}
                />
                <div className="min-w-0">
                  <p className="truncate font-bold text-[var(--admin-text)]">{selected.name}</p>
                  <p className="truncate text-xs text-[var(--admin-text-muted)]">{selected.email}</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-[var(--admin-text-muted)]">
                  <Phone className="size-3.5 text-[var(--admin-text-muted)]" /> Téléphone
                </div>
                <CopyPill label="Tél" value={selected.phone} />
                <div className="flex items-center gap-2 pt-1 text-xs text-[var(--admin-text-muted)]">
                  <Mail className="size-3.5 text-[var(--admin-text-muted)]" /> Email
                </div>
                <CopyPill label="Email" value={selected.email} />
              </div>

              <div>
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)]">
                  UIDs enregistrés
                </h3>
                <div className="flex flex-wrap gap-2">
                  {selected.uids.length ? (
                    selected.uids.map((uid) => (
                      <CopyPill key={`${uid.label}-${uid.value}`} label={uid.label} value={uid.value} />
                    ))
                  ) : (
                    <p className="text-xs text-[var(--admin-text-faint)]">Aucun UID enregistré.</p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--admin-text-muted)]">
                  Dernières commandes
                </h3>
                <div className="space-y-2">
                  {selected.recentOrders.length ? (
                    selected.recentOrders.map((order) => (
                      <div
                        key={order.reference}
                        className="rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-input)] px-3 py-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-[var(--admin-text-muted)]">
                            {order.reference}
                          </span>
                          <span className="text-[10px] font-bold uppercase text-[var(--admin-text-muted)]">
                            <span className={ORDER_TONE[order.status]}>
                              {ORDER_STATUS_LABELS[order.status]}
                            </span>
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[var(--admin-text-secondary)]">{order.label}</p>
                        <p className="mt-0.5 text-xs font-bold text-[var(--admin-text)]">
                          {formatAr(order.amountAr)}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-[var(--admin-text-faint)]">Aucune commande.</p>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-[var(--admin-border-strong)] bg-[var(--admin-input)] px-3 py-2 text-xs text-[var(--admin-text-muted)]">
                Méthode favorite : <span className="text-[var(--admin-text-secondary)]">{selected.method}</span>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <a
                  href={`https://wa.me/${formatPhoneForWa(selected.phone)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-xs font-bold text-emerald-400 transition-colors hover:bg-emerald-500/20"
                >
                  <MessageCircle className="size-4" /> Contacter
                </a>
                <button
                  type="button"
                  onClick={() => toggleBlocked(selected)}
                  className={cn(
                    "inline-flex h-10 items-center justify-center gap-2 rounded-lg border text-xs font-bold transition-colors",
                    selected.status === "blocked"
                      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                      : "border-red-500/25 bg-red-500/10 text-red-400 hover:bg-red-500/20",
                  )}
                >
                  {selected.status === "blocked" ? "Réactiver" : "Suspendre"}
                </button>
              </div>
            </div>
          </AdminPanel>
        ) : (
          <AdminPanel className="p-10 text-center text-sm text-[var(--admin-text-muted)]">
            Sélectionnez un client pour voir sa fiche.
          </AdminPanel>
        )}
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text)]">
          <DialogTitle className="text-[var(--admin-text)]">Ajouter un client</DialogTitle>
          <DialogDescription className="text-[var(--admin-text-muted)]">
            Le client est ajouté à cette session d'administration.
          </DialogDescription>
          <div className="space-y-4 pt-2">
            <AdminField label="Nom">
              <input
                className="admin-input"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder="Ex. Rakoto Jean"
              />
            </AdminField>
            <AdminField label="Email">
              <input
                className="admin-input"
                type="email"
                value={newEmail}
                onChange={(event) => setNewEmail(event.target.value)}
                placeholder="client@exemple.com"
              />
            </AdminField>
            <AdminField label="Téléphone">
              <input
                className="admin-input"
                value={newPhone}
                onChange={(event) => setNewPhone(event.target.value)}
                placeholder="034 12 345 67"
              />
            </AdminField>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="h-10 rounded-lg border border-[var(--admin-border)] px-4 text-sm font-semibold text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={addClient}
                className="admin-gradient h-10 rounded-lg px-4 text-sm font-bold text-[var(--brand-on-solid)]"
              >
                Ajouter
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
