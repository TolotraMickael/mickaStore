import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Eye,
  Gamepad2,
  Gift,
  Images,
  Loader2,
  Package,
  Plus,
  RefreshCcw,
  Save,
  Search,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import {
  AdminField,
  AdminIconButton,
  AdminPanel,
  AdminSelect,
  AdminSaveButton,
  AdminThumb,
  AdminToggle,
} from "@/components/admin/admin-ui";
import { MediaGalleryDialog } from "@/components/admin/media-gallery-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useGames, useGiftCards, useProducts } from "@/hooks/use-catalog";
import { usePageMeta } from "@/hooks/use-page-meta";
import {
  addGame,
  addProduct,
  deleteProduct,
  saveGame,
  saveProduct,
} from "@/lib/admin-catalog-api";
import { isFirebaseConfigured } from "@/lib/firebase";
import { isProductAvailable } from "@/lib/unavailable-games";
import { useAuthStore } from "@/store/auth-store";
import type { Game, Product } from "@/types/catalog";

type GameFilter = "all" | "topup" | "giftcard";

const GAME_FILTERS: { id: GameFilter; label: string }[] = [
  { id: "all", label: "Tous" },
  { id: "topup", label: "Top-up" },
  { id: "giftcard", label: "Giftcards" },
];

const CATEGORY_OPTIONS = [
  {
    value: "topup" as const,
    label: "Top-up (Recharge)",
    icon: <Gamepad2 className="size-4" />,
  },
  {
    value: "giftcard" as const,
    label: "Carte cadeau",
    icon: <Gift className="size-4" />,
  },
];

function toInt(value: string | number, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : fallback;
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function normalizeGame(game: Game): Game {
  return {
    ...game,
    order: toInt(game.order, 0),
    deliveryMinutes: toInt(game.deliveryMinutes, 10),
    active: game.active !== false,
  };
}

function normalizeProduct(product: Product): Product {
  return {
    ...product,
    amount: toInt(product.amount, 0),
    priceAr: toInt(product.priceAr, 0),
    oldPriceAr: product.oldPriceAr ? toInt(product.oldPriceAr, 0) : undefined,
    active: product.active !== false,
    inStock: product.inStock !== false,
  };
}

function emptyProduct(gameId: string): Product {
  return {
    id: "",
    gameId,
    name: "",
    amount: 0,
    priceAr: 0,
    oldPriceAr: undefined,
    badge: "",
    active: true,
    inStock: true,
    popular: false,
  };
}

export default function AdminCatalogPage() {
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const isAdmin = profile?.role === "admin";

  usePageMeta({
    title: "Admin - Catalogue",
    description: "Gestion du catalogue MickaStore.",
    canonicalPath: "/admin/catalogue",
    noindex: true,
  });

  const games = useGames({ includeInactive: true });
  const giftCards = useGiftCards({ includeInactive: true });
  const products = useProducts(undefined, { includeInactive: true });

  const [gameFilter, setGameFilter] = useState<GameFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedGameId, setSelectedGameId] = useState("");
  const [gameDraft, setGameDraft] = useState<Game | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [productDrafts, setProductDrafts] = useState<Record<string, Product>>({});
  const [newGameOpen, setNewGameOpen] = useState(false);
  const [newGameName, setNewGameName] = useState("");
  const [newGameCategory, setNewGameCategory] = useState<Game["category"]>("topup");
  const [productDraft, setProductDraft] = useState<Product | null>(null);
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const allGames = useMemo(
    () =>
      [...(games.data ?? []), ...(giftCards.data ?? [])].sort(
        (a, b) => a.order - b.order,
      ),
    [games.data, giftCards.data],
  );

  const visibleGames = useMemo(() => {
    const term = search.trim().toLowerCase();
    return allGames.filter((game) => {
      const byCategory = gameFilter === "all" || game.category === gameFilter;
      const bySearch =
        !term ||
        game.name.toLowerCase().includes(term) ||
        game.slug.toLowerCase().includes(term);
      return byCategory && bySearch;
    });
  }, [allGames, gameFilter, search]);

  const selectedGame =
    visibleGames.find(
      (game) => game.id === selectedGameId || game.slug === selectedGameId,
    ) ??
    visibleGames[0] ??
    null;

  const allProducts = products.data ?? [];
  const selectedProducts = useMemo(
    () => allProducts.filter((product) => product.gameId === selectedGame?.id),
    [allProducts, selectedGame?.id],
  );

  const selectedSoldOut = selectedGame
    ? selectedProducts.length > 0 &&
      !selectedProducts.some(isProductAvailable)
    : false;

  function gameAvailability(game: Game): boolean {
    if (game.active === false) return false;
    const gameProducts = allProducts.filter((product) => product.gameId === game.id);
    if (gameProducts.length === 0) return true;
    return gameProducts.some(isProductAvailable);
  }

  useEffect(() => {
    if (
      !visibleGames.some(
        (game) => game.id === selectedGameId || game.slug === selectedGameId,
      )
    ) {
      setSelectedGameId(visibleGames[0]?.id ?? "");
    }
  }, [visibleGames, selectedGameId]);

  useEffect(() => {
    setGameDraft(selectedGame ? { ...selectedGame } : null);
  }, [selectedGame?.id]);

  useEffect(() => {
    setProductDrafts(
      Object.fromEntries(selectedProducts.map((product) => [product.id, { ...product }])),
    );
  }, [selectedGame?.id, selectedProducts]);

  const refreshAll = async () => {
    await Promise.all([games.refetch(), giftCards.refetch(), products.refetch()]);
  };

  const reportError = (caught: unknown, fallback: string) => {
    setError(caught instanceof Error ? caught.message : fallback);
  };

  const onSaveGame = async () => {
    if (!gameDraft) return;
    setBusyKey(`game:${gameDraft.id}`);
    setError(null);
    setNotice(null);
    try {
      await saveGame(normalizeGame(gameDraft));
      setNotice(`Jeu "${gameDraft.name}" enregistré.`);
      await refreshAll();
    } catch (caught) {
      reportError(caught, "Enregistrement impossible.");
    } finally {
      setBusyKey(null);
    }
  };

  const onCreateGame = async () => {
    const name = newGameName.trim();
    if (!name) return;
    const slug = slugify(name);
    setBusyKey("new-game");
    setError(null);
    setNotice(null);
    try {
      const nextOrder = Math.max(0, ...allGames.map((game) => game.order)) + 1;
      await addGame({
        name,
        slug,
        publisher: "MickaStore",
        category: newGameCategory,
        image: "",
        accent: "from-pink-500 to-orange-500",
        initials: name.slice(0, 2).toUpperCase(),
        popular: false,
        order: nextOrder,
        fields: [
          {
            key: "playerId",
            labelKey: "fields.playerId.label",
            placeholderKey: "fields.playerId.placeholder",
            required: true,
          },
        ],
        deliveryMinutes: 10,
        active: true,
      });
      setNewGameOpen(false);
      setNewGameName("");
      setSelectedGameId(slug);
      setNotice(`Jeu "${name}" créé.`);
      await refreshAll();
    } catch (caught) {
      reportError(caught, "Création impossible.");
    } finally {
      setBusyKey(null);
    }
  };

  const onSaveProductRow = async (product: Product) => {
    setBusyKey(`product:${product.id}`);
    setError(null);
    setNotice(null);
    try {
      const normalized = normalizeProduct(product);
      await saveProduct(normalized);
      setProductDrafts((current) => ({ ...current, [product.id]: normalized }));
      setNotice(`Pack "${normalized.name}" enregistré.`);
      await products.refetch();
    } catch (caught) {
      reportError(caught, "Enregistrement impossible.");
    } finally {
      setBusyKey(null);
    }
  };

  const onSaveProductDialog = async () => {
    if (!productDraft) return;
    setBusyKey(`product:${productDraft.id || "new"}`);
    setError(null);
    setNotice(null);
    try {
      const normalized = normalizeProduct(productDraft);
      if (normalized.id) {
        await saveProduct(normalized);
        setNotice(`Pack "${normalized.name}" enregistré.`);
      } else {
        const { id: _id, ...data } = normalized;
        await addProduct(data);
        setNotice(`Pack "${normalized.name}" ajouté.`);
      }
      setProductDialogOpen(false);
      await products.refetch();
    } catch (caught) {
      reportError(caught, "Enregistrement impossible.");
    } finally {
      setBusyKey(null);
    }
  };

  const onToggleStock = async (product: Product) => {
    setBusyKey(`stock:${product.id}`);
    setError(null);
    setNotice(null);
    try {
      const inStock = product.inStock === false;
      const next = normalizeProduct({ ...product, inStock });
      await saveProduct(next);
      setProductDrafts((current) => ({ ...current, [product.id]: next }));
      setNotice(inStock ? "Pack réapprovisionné." : "Pack en rupture de stock.");
      await products.refetch();
    } catch (caught) {
      reportError(caught, "Mise à jour impossible.");
    } finally {
      setBusyKey(null);
    }
  };

  const onDeleteProduct = async () => {
    if (!deleteId) return;
    setBusyKey(`delete:${deleteId}`);
    setError(null);
    setNotice(null);
    try {
      await deleteProduct(deleteId);
      setDeleteId(null);
      setNotice("Pack supprimé.");
      await products.refetch();
    } catch (caught) {
      reportError(caught, "Suppression impossible.");
    } finally {
      setBusyKey(null);
    }
  };

  if (!isFirebaseConfigured) {
    return (
      <div className="mx-auto max-w-md py-20 text-center text-sm text-[var(--admin-text-muted)]">
        Firebase requis.
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <ShieldAlert className="mx-auto size-10 text-red-400" />
        <h1 className="mt-3 text-xl font-extrabold">Accès refusé</h1>
        <p className="mt-2 text-sm text-[var(--admin-text-muted)]">
          Connectez-vous avec un compte admin.
        </p>
      </div>
    );
  }

  const loading = games.isFetching || giftCards.isFetching || products.isFetching;
  const previewHref = gameDraft
    ? gameDraft.category === "giftcard"
      ? "/cartes-cadeaux"
      : `/jeu/${gameDraft.slug}`
    : "/";

  return (
    <div className="space-y-6 text-[var(--admin-text)]">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--admin-text)]">
            Catalogue
          </h1>
          <p className="mt-1 text-sm text-[var(--admin-text-muted)]">
            Modifiez prix, disponibilité, images et packs des jeux/produits.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshAll()}
            disabled={loading}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 text-sm font-semibold text-[var(--admin-text-secondary)] transition-colors hover:text-[var(--admin-text)] disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RefreshCcw className="size-4" />
            )}
            Rafraîchir
          </button>
          <AdminSaveButton
            label="Nouveau jeu"
            icon={<Plus className="size-4" />}
            onClick={() => setNewGameOpen(true)}
            className="hidden sm:inline-flex"
          />
          <button
            type="button"
            aria-label="Nouveau jeu"
            onClick={() => setNewGameOpen(true)}
            className="admin-gradient grid size-10 place-items-center rounded-lg text-[var(--brand-on-solid)] sm:hidden"
          >
            <Plus className="size-5" />
          </button>
        </div>
      </header>

      {notice ? (
        <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm font-medium text-emerald-400">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm font-medium text-red-400">
          {error}
        </p>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <AdminPanel className="flex min-h-0 flex-col overflow-hidden">
          <div className="border-b border-[var(--admin-border)] px-4 py-4">
            <h2 className="text-sm font-bold text-[var(--admin-text)]">Jeux / cartes</h2>
            <div className="relative mt-3">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--admin-text-faint)]" />
              <input
                className="admin-input pl-9"
                placeholder="Rechercher un jeu..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
              {GAME_FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setGameFilter(item.id)}
                  className={`admin-chip shrink-0 ${
                    gameFilter === item.id ? "admin-chip-active" : ""
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="no-scrollbar flex gap-3 overflow-x-auto p-4 xl:hidden">
            {visibleGames.map((game) => {
              const available = gameAvailability(game);
              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => setSelectedGameId(game.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                    selectedGame?.id === game.id
                      ? "admin-selected-card border-[1.5px] border-transparent text-[var(--admin-text)]"
                      : "border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]"
                  }`}
                >
                  <AdminThumb src={game.image} initials={game.initials} className="size-8" />
                  {game.name}
                  <span
                    className={`size-1.5 rounded-full ${
                      available
                        ? "bg-[var(--status-success)]"
                        : game.active === false
                          ? "bg-red-400"
                          : "bg-amber-400"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="hidden flex-1 space-y-2 overflow-y-auto p-3 xl:block xl:max-h-[760px]">
            {visibleGames.map((game) => {
              const gameProducts = allProducts.filter((p) => p.gameId === game.id);
              const soldOut =
                gameProducts.length > 0 && !gameProducts.some(isProductAvailable);
              const selected = selectedGame?.id === game.id;
              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => setSelectedGameId(game.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                    selected
                      ? "admin-selected-card border-[1.5px] border-transparent"
                      : "border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:border-[var(--brand-rose)]/30"
                  }`}
                >
                  <span className="relative shrink-0">
                    <AdminThumb
                      src={game.image}
                      initials={game.initials}
                      className="size-10 rounded-lg"
                    />
                    {game.id === "freefire" ? (
                      <span className="absolute -bottom-0.5 -right-0.5 grid size-3.5 place-items-center rounded-full border border-[var(--admin-surface)] bg-brand-gradient text-[7px] font-black text-[var(--brand-on-solid)]">
                        G
                      </span>
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-[var(--admin-text)]">
                      {game.name}
                    </span>
                    <span className="block truncate text-[11px] text-[var(--admin-text-muted)]">
                      {game.category === "topup" ? "Top-up" : "Carte cadeau"}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full border border-[var(--admin-border-strong)] bg-[var(--admin-surface-muted)] px-2.5 py-1 text-[10px] font-medium text-[var(--admin-text-secondary)]">
                      {gameProducts.length} packs
                    </span>
                    <span
                      className={`size-2 rounded-full ${
                        game.active === false
                          ? "bg-red-400"
                          : soldOut
                            ? "bg-amber-400"
                            : "bg-[var(--status-success)]"
                      }`}
                    />
                  </span>
                </button>
              );
            })}
            {visibleGames.length === 0 ? (
              <p className="p-4 text-center text-xs text-[var(--admin-text-muted)]">Aucun résultat.</p>
            ) : null}
          </div>
        </AdminPanel>

        <div className="space-y-6">
          {selectedGame && gameDraft ? (
            <AdminPanel className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--admin-border)] px-5 py-4">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-bold text-[var(--admin-text)]">
                    Jeu : {gameDraft.name}
                  </h2>
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`size-2 shrink-0 rounded-full shadow-[0_0_10px_currentColor] ${
                        selectedGame.active === false
                          ? "bg-red-400 text-red-400"
                          : selectedSoldOut
                            ? "bg-amber-400 text-amber-400"
                            : "bg-emerald-400 text-emerald-400"
                      }`}
                    />
                    <span className="mt-1 inline-block rounded-md border border-[var(--admin-border)] bg-[var(--admin-bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--admin-text-muted)]">
                      ID: {gameDraft.slug}
                    </span>
                  </div>
                </div>
                <a
                  href={previewHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] px-3 text-xs font-semibold text-[var(--admin-text-muted)] transition-colors hover:text-[var(--admin-text)]"
                >
                  <Eye className="size-4" /> Aperçu client
                </a>
              </div>

              <div className="p-5">
                <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_3fr]">
                  <div className="min-w-0">
                    <div className="relative w-24 overflow-hidden rounded-xl border border-[var(--admin-border)] bg-[var(--admin-bg)] sm:w-28 md:w-full md:max-w-[216px]">
                      <AdminThumb
                        src={gameDraft.image}
                        initials={gameDraft.initials}
                        className="aspect-square w-full rounded-none border-0"
                      />
                      <button
                        type="button"
                        onClick={() => setGalleryOpen(true)}
                        className="absolute bottom-0 left-0 right-0 hidden h-9 items-center justify-center gap-2 rounded-none bg-muted/90 p-2 text-xs font-bold text-muted-foreground backdrop-blur transition-colors hover:text-foreground active:scale-[0.98] md:inline-flex"
                      >
                        <Images className="size-4" /> Choisir
                      </button>
                      <button
                        type="button"
                        aria-label="Choisir dans la galerie"
                        onClick={() => setGalleryOpen(true)}
                        className="absolute bottom-[-1px] left-0 right-0 grid h-8 place-items-center rounded-none bg-muted/90 text-muted-foreground backdrop-blur transition-colors hover:text-foreground active:scale-[0.98] md:hidden"
                      >
                        <Images className="size-4" />
                      </button>
                    </div>
                  </div>

                  <div className="min-w-0 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <AdminField label="Nom du jeu">
                        <input
                          className="admin-input"
                          value={gameDraft.name}
                          onChange={(event) =>
                            setGameDraft((current) =>
                              current
                                ? { ...current, name: event.target.value }
                                : current,
                            )
                          }
                        />
                      </AdminField>
                      <AdminField label="Slug URL">
                        <div className="relative">
                          <input
                            className="admin-input pr-10"
                            value={gameDraft.slug}
                            onChange={(event) =>
                              setGameDraft((current) =>
                                current
                                  ? { ...current, slug: event.target.value }
                                  : current,
                              )
                            }
                          />
                          <button
                            type="button"
                            title="Synchroniser le slug depuis le nom"
                            aria-label="Synchroniser le slug depuis le nom"
                            onClick={() =>
                              setGameDraft((current) =>
                                current
                                  ? { ...current, slug: slugify(current.name) }
                                  : current,
                              )
                            }
                            className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-[var(--admin-text-muted)] transition-colors hover:text-[var(--brand-rose)]"
                          >
                            <RefreshCcw className="size-3.5" />
                          </button>
                        </div>
                      </AdminField>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <AdminField label="Catégorie">
                        <AdminSelect
                          ariaLabel="Catégorie"
                          value={gameDraft.category}
                          options={CATEGORY_OPTIONS}
                          onChange={(category) =>
                            setGameDraft((current) =>
                              current ? { ...current, category } : current,
                            )
                          }
                        />
                      </AdminField>
                      <AdminField label="Délai livraison">
                        <div className="relative">
                          <input
                            className="admin-input pr-10"
                            type="number"
                            value={String(gameDraft.deliveryMinutes ?? 10)}
                            onChange={(event) =>
                              setGameDraft((current) =>
                                current
                                  ? {
                                      ...current,
                                      deliveryMinutes: toInt(event.target.value, 10),
                                    }
                                  : current,
                              )
                            }
                          />
                          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-[var(--admin-border)] bg-[var(--admin-surface)] px-1.5 py-0.5 text-[10px] text-[var(--admin-text-muted)]">
                            min
                          </span>
                        </div>
                      </AdminField>
                      <AdminField label="Ordre d'affichage">
                        <div className="relative">
                          <input
                            className="admin-input pr-9"
                            type="number"
                            value={String(gameDraft.order ?? 0)}
                            onChange={(event) =>
                              setGameDraft((current) =>
                                current
                                  ? { ...current, order: toInt(event.target.value, 0) }
                                  : current,
                              )
                            }
                          />
                          <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 flex-col">
                            <button
                              type="button"
                              aria-label="Monter"
                              onClick={() =>
                                setGameDraft((current) =>
                                  current ? { ...current, order: current.order + 1 } : current,
                                )
                              }
                              className="grid h-4 w-5 place-items-center rounded-t text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]"
                            >
                              <ChevronUp className="size-3" />
                            </button>
                            <button
                              type="button"
                              aria-label="Descendre"
                              onClick={() =>
                                setGameDraft((current) =>
                                  current ? { ...current, order: current.order - 1 } : current,
                                )
                              }
                              className="grid h-4 w-5 place-items-center rounded-b text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]"
                            >
                              <ChevronDown className="size-3" />
                            </button>
                          </div>
                        </div>
                      </AdminField>
                    </div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--admin-border)] pt-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 rounded-full border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] px-3 py-2">
                      <AdminToggle
                        checked={gameDraft.active !== false}
                        onChange={(value) =>
                          setGameDraft((current) =>
                            current ? { ...current, active: value } : current,
                          )
                        }
                      />
                      <span className="text-xs font-semibold text-[var(--admin-text-secondary)]">
                        Actif (visible)
                      </span>
                    </div>
                    <div className="flex items-center gap-2 rounded-full border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] px-3 py-2">
                      <AdminToggle
                        checked={Boolean(gameDraft.popular)}
                        onChange={(value) =>
                          setGameDraft((current) =>
                            current ? { ...current, popular: value } : current,
                          )
                        }
                      />
                      <span className="text-xs font-semibold text-[var(--admin-text-secondary)]">
                        Populaire
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => selectedGame && setGameDraft({ ...selectedGame })}
                      className="text-xs font-semibold text-[var(--admin-text-muted)] transition-colors hover:text-[var(--admin-text)]"
                    >
                      Réinitialiser
                    </button>
                    <AdminSaveButton
                      label="Enregistrer"
                      icon={<Save className="size-4" />}
                      loading={busyKey === `game:${gameDraft.id}`}
                      onClick={() => void onSaveGame()}
                    />
                  </div>
                </div>
                  </div>
                </div>

              </div>
            </AdminPanel>
          ) : (
            <AdminPanel className="p-10 text-center text-sm text-[var(--admin-text-muted)]">
              Sélectionnez un jeu pour l'éditer.
            </AdminPanel>
          )}

          <AdminPanel className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--admin-border)] px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-[var(--admin-text)]">
                  Produits / prix - {selectedGame?.name ?? "-"}
                </h2>
                <p className="text-xs text-[var(--admin-text-muted)]">Packs et tarifs de recharge</p>
              </div>
              <button
                type="button"
                disabled={!selectedGame}
                onClick={() =>
                  selectedGame && setProductDraft(emptyProduct(selectedGame.id))
                }
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--brand-rose)]/30 bg-[var(--brand-rose)]/10 px-3 text-xs font-bold text-[var(--brand-rose)] transition-colors hover:bg-[var(--brand-rose)]/20 disabled:opacity-50"
              >
                <Plus className="size-4" /> Ajouter un pack
              </button>
            </div>

            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[980px] text-left text-xs">
                <thead className="bg-[var(--admin-hover)] text-[10px] uppercase tracking-wider text-[var(--admin-text-muted)]">
                  <tr>
                    {["Nom", "Montant", "Prix (Ar)", "Ancien prix", "Badge", "Visibilité", "Populaire", "Actions"].map(
                      (header) => (
                        <th key={header} className="px-3 py-3 font-semibold">
                          {header}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {selectedProducts.map((product) => {
                    const draft = productDrafts[product.id] ?? product;
                    const update = (patch: Partial<Product>) =>
                      setProductDrafts((current) => ({
                        ...current,
                        [product.id]: { ...draft, ...patch },
                      }));
                    return (
                      <tr key={product.id} className="hover:bg-[var(--admin-hover)]">
                        <td className="px-3 py-2">
                          <input
                            className="admin-input h-9 px-2 text-xs"
                            value={draft.name}
                            onChange={(event) => update({ name: event.target.value })}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            className="admin-input h-9 px-2 text-xs"
                            type="number"
                            value={draft.amount}
                            onChange={(event) =>
                              update({ amount: toInt(event.target.value, 0) })
                            }
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            className="admin-input h-9 px-2 text-xs"
                            type="number"
                            value={draft.priceAr}
                            onChange={(event) =>
                              update({ priceAr: toInt(event.target.value, 0) })
                            }
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            className="admin-input h-9 px-2 text-xs"
                            type="number"
                            value={draft.oldPriceAr ?? ""}
                            onChange={(event) =>
                              update({
                                oldPriceAr: event.target.value
                                  ? toInt(event.target.value, 0)
                                  : undefined,
                              })
                            }
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            className="admin-input h-9 px-2 text-xs"
                            value={draft.badge ?? ""}
                            onChange={(event) =>
                              update({ badge: event.target.value || undefined })
                            }
                          />
                        </td>
                        <td className="px-3 py-2">
                          <AdminToggle
                            checked={draft.active !== false}
                            onChange={(value) => update({ active: value })}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <AdminToggle
                            checked={Boolean(draft.popular)}
                            onChange={(value) => update({ popular: value })}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-1.5">
                            <AdminIconButton
                              label="Enregistrer"
                              tone="rose"
                              disabled={busyKey === `product:${product.id}`}
                              onClick={() => void onSaveProductRow(draft)}
                            >
                              <Save className="size-4" />
                            </AdminIconButton>
                            <AdminIconButton
                              label={
                                draft.inStock === false
                                  ? "Réapprovisionner"
                                  : "Marquer en rupture"
                              }
                              tone={draft.inStock === false ? "rose" : "amber"}
                              disabled={busyKey === `stock:${product.id}`}
                              onClick={() => void onToggleStock(draft)}
                            >
                              <AlertTriangle className="size-4" />
                            </AdminIconButton>
                            <AdminIconButton
                              label="Supprimer le pack"
                              tone="red"
                              onClick={() => setDeleteId(product.id)}
                            >
                              <Trash2 className="size-4" />
                            </AdminIconButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 p-4 lg:hidden">
              {selectedProducts.length === 0 ? (
                <p className="text-center text-xs text-[var(--admin-text-muted)]">Aucun pack.</p>
              ) : null}
              {selectedProducts.map((product) => {
                const draft = productDrafts[product.id] ?? product;
                const update = (patch: Partial<Product>) =>
                  setProductDrafts((current) => ({
                    ...current,
                    [product.id]: { ...draft, ...patch },
                  }));
                return (
                  <div key={product.id} className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <Package className="size-4 shrink-0 text-[var(--brand-rose)]" />
                        <span className="truncate text-sm font-bold text-[var(--admin-text)]">
                          {draft.name}
                        </span>
                        {draft.badge ? (
                          <span className="shrink-0 rounded-full border border-[var(--brand-rose)]/30 bg-[var(--brand-rose)]/10 px-2 py-0.5 text-[10px] font-bold text-[var(--brand-rose)]">
                            {draft.badge}
                          </span>
                        ) : null}
                      </div>
                      <AdminToggle
                        checked={draft.active !== false}
                        onChange={(value) => update({ active: value })}
                      />
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      <AdminField label="Montant">
                        <input
                          className="admin-input h-9 px-2 text-xs"
                          type="number"
                          value={draft.amount}
                          onChange={(event) =>
                            update({ amount: toInt(event.target.value, 0) })
                          }
                        />
                      </AdminField>
                      <AdminField label="Prix (Ar)">
                        <input
                          className="admin-input h-9 px-2 text-xs"
                          type="number"
                          value={draft.priceAr}
                          onChange={(event) =>
                            update({ priceAr: toInt(event.target.value, 0) })
                          }
                        />
                      </AdminField>
                      <AdminField label="Ancien (Ar)">
                        <input
                          className="admin-input h-9 px-2 text-xs"
                          type="number"
                          value={draft.oldPriceAr ?? ""}
                          onChange={(event) =>
                            update({
                              oldPriceAr: event.target.value
                                ? toInt(event.target.value, 0)
                                : undefined,
                            })
                          }
                        />
                      </AdminField>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <AdminToggle
                          checked={Boolean(draft.popular)}
                          onChange={(value) => update({ popular: value })}
                        />
                        <AdminIconButton
                          label="Supprimer le pack"
                          tone="red"
                          onClick={() => setDeleteId(product.id)}
                        >
                          <Trash2 className="size-4" />
                        </AdminIconButton>
                      </div>
                      <AdminSaveButton
                        label="Enregistrer"
                        loading={busyKey === `product:${product.id}`}
                        onClick={() => void onSaveProductRow(draft)}
                        className="h-9 px-3 text-xs"
                      />
                    </div>
                    {draft.inStock === false ? (
                      <p className="mt-2 text-[11px] font-semibold text-amber-400">
                        Rupture de stock - carte non cliquable si tous les packs sont épuisés.
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </AdminPanel>
          {/* <p className="text-xs text-[var(--admin-text-faint)]">
            Une carte devient non cliquable sur le site et dans l'application si le jeu est
            inactif ou si tous ses packs sont en rupture de stock.Utilisez une URL https pour
            changer une image sans rebuild mobile.
          </p> */}
        </div>
      </div>

      <Dialog open={newGameOpen} onOpenChange={setNewGameOpen}>
        <DialogContent className="border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text)]">
          <DialogTitle>Nouveau jeu</DialogTitle>
          <DialogDescription className="text-[var(--admin-text-muted)]">
            Créez une fiche, puis éditez ses packs et son image.
          </DialogDescription>
          <div className="mt-4 space-y-4">
            <AdminField label="Nom">
              <Input
                className="admin-input"
                value={newGameName}
                onChange={(event) => setNewGameName(event.target.value)}
                placeholder="Ex. Call of Duty Mobile"
              />
            </AdminField>
            <AdminField label="Catégorie">
              <AdminSelect
                ariaLabel="Catégorie du nouveau jeu"
                value={newGameCategory}
                options={CATEGORY_OPTIONS}
                onChange={setNewGameCategory}
              />
            </AdminField>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewGameOpen(false)}
                className="h-10 rounded-lg border border-[var(--admin-border)] px-4 text-sm font-semibold text-[var(--admin-text-muted)]"
              >
                Annuler
              </button>
              <AdminSaveButton
                label="Créer"
                icon={<Plus className="size-4" />}
                loading={busyKey === "new-game"}
                onClick={() => void onCreateGame()}
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={productDialogOpen} onOpenChange={setProductDialogOpen}>
        <DialogContent className="border-[var(--admin-border)] bg-[var(--admin-surface)] text-[var(--admin-text)]">
          <DialogTitle>Ajouter un pack</DialogTitle>
          <DialogDescription className="text-[var(--admin-text-muted)]">
            {selectedGame?.name} - les prix sont en ariary.
          </DialogDescription>
          {productDraft ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <AdminField label="Nom" className="sm:col-span-2">
                <Input
                  className="admin-input"
                  value={productDraft.name}
                  onChange={(event) =>
                    setProductDraft({ ...productDraft, name: event.target.value })
                  }
                />
              </AdminField>
              <AdminField label="Montant">
                <Input
                  className="admin-input"
                  type="number"
                  value={productDraft.amount}
                  onChange={(event) =>
                    setProductDraft({
                      ...productDraft,
                      amount: toInt(event.target.value, 0),
                    })
                  }
                />
              </AdminField>
              <AdminField label="Prix (Ar)">
                <Input
                  className="admin-input"
                  type="number"
                  value={productDraft.priceAr}
                  onChange={(event) =>
                    setProductDraft({
                      ...productDraft,
                      priceAr: toInt(event.target.value, 0),
                    })
                  }
                />
              </AdminField>
              <AdminField label="Ancien prix">
                <Input
                  className="admin-input"
                  type="number"
                  value={productDraft.oldPriceAr ?? ""}
                  onChange={(event) =>
                    setProductDraft({
                      ...productDraft,
                      oldPriceAr: event.target.value
                        ? toInt(event.target.value, 0)
                        : undefined,
                    })
                  }
                />
              </AdminField>
              <AdminField label="Badge">
                <Input
                  className="admin-input"
                  value={productDraft.badge ?? ""}
                  onChange={(event) =>
                    setProductDraft({
                      ...productDraft,
                      badge: event.target.value || undefined,
                    })
                  }
                />
              </AdminField>
              <div className="flex items-center gap-5 sm:col-span-2">
                <AdminToggle
                  checked={productDraft.active !== false}
                  label="Actif"
                  onChange={(value) =>
                    setProductDraft({ ...productDraft, active: value })
                  }
                />
                <AdminToggle
                  checked={Boolean(productDraft.popular)}
                  label="Populaire"
                  onChange={(value) =>
                    setProductDraft({ ...productDraft, popular: value })
                  }
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setProductDialogOpen(false)}
                  className="h-10 rounded-lg border border-[var(--admin-border)] px-4 text-sm font-semibold text-[var(--admin-text-muted)]"
                >
                  Annuler
                </button>
                <AdminSaveButton
                  label="Ajouter le pack"
                  icon={<Plus className="size-4" />}
                  loading={busyKey === `product:${productDraft.id || "new"}`}
                  onClick={() => void onSaveProductDialog()}
                />
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
        title="Supprimer le pack ?"
        description="Cette action est définitive."
        confirmLabel="Supprimer"
        destructive
        loading={busyKey?.startsWith("delete:")}
        onConfirm={() => void onDeleteProduct()}
      />

      <MediaGalleryDialog
        open={galleryOpen}
        onOpenChange={setGalleryOpen}
        selectedPath={gameDraft?.image ?? ""}
        onSelect={(path) =>
          setGameDraft((current) =>
            current ? { ...current, image: path } : current,
          )
        }
      />
    </div>
  );
}
