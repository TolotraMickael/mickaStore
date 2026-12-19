import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Search, Gift, Gamepad2 } from "lucide-react";
import { GameCard } from "@/components/catalog/game-card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useGames, useGiftCards, useProducts } from "@/hooks/use-catalog";
import { isGameUnavailable } from "@/lib/unavailable-games";
import type { Game, Product } from "@/types/catalog";


function sortGamesForHome(games: Game[], products: Product[]) {
  const availablePriority = (id: string) => {
    if (id === "pubg") return 0;
    if (id === "freefire") return 1;
    return 2;
  };
  return [...games].sort((a, b) => {
    const au = isGameUnavailable(a, products) ? 1 : 0;
    const bu = isGameUnavailable(b, products) ? 1 : 0;
    if (au !== bu) return au - bu;
    const ap = availablePriority(a.id);
    const bp = availablePriority(b.id);
    if (ap !== bp) return ap - bp;
    return (a.order ?? 999) - (b.order ?? 999);
  });
}

function CatalogGrid({
  games,
  products,
  query,
  loading,
}: {
  games: Game[];
  products: Product[];
  query: string;
  loading: boolean;
}) {
  const { t } = useTranslation();
  const normalized = query.trim().toLowerCase();
  const filtered = normalized
    ? games.filter(
        (game) =>
          game.name.toLowerCase().includes(normalized) ||
          game.publisher.toLowerCase().includes(normalized),
      )
    : games;
  const sorted = sortGamesForHome(filtered, products);

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="overflow-hidden rounded-lg border">
            <Skeleton className="aspect-[4/3] rounded-none" />
            <div className="space-y-2 p-3">
              <Skeleton className="h-3.5 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!sorted.length) {
    return (
      <p className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
        {t("common.empty")}
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {sorted.map((game) => (
        <GameCard key={game.id} game={game} products={products} />
      ))}
    </div>
  );
}

export function CatalogSection() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const games = useGames();
  const giftCards = useGiftCards();
  const products = useProducts();

  return (
    <section id="catalogue" className="container-page scroll-mt-20 py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {t("home.gamesTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("home.gamesSubtitle")}
          </p>
        </div>
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("common.searchPlaceholder")}
            className="pl-9"
            aria-label={t("common.search")}
          />
        </div>
      </div>

      <Tabs defaultValue="topup" className="mt-6">
        <TabsList>
          <TabsTrigger value="topup">
            <Gamepad2 className="size-4" />
            {t("home.topupTab")}
          </TabsTrigger>
          <TabsTrigger value="giftcards">
            <Gift className="size-4" />
            {t("home.giftCardsTab")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="topup">
          <CatalogGrid
            games={games.data ?? []}
            products={products.data ?? []}
            query={query}
            loading={games.isLoading}
          />
        </TabsContent>
        <TabsContent value="giftcards">
          <CatalogGrid
            games={giftCards.data ?? []}
            products={products.data ?? []}
            query={query}
            loading={giftCards.isLoading}
          />
        </TabsContent>
      </Tabs>
    </section>
  );
}
