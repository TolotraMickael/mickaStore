import { useQuery } from "@tanstack/react-query";
import {
  fetchGame,
  fetchGames,
  fetchGiftCards,
  fetchProducts,
} from "@/lib/catalog-api";

export const catalogKeys = {
  all: ["catalog"] as const,
  games: () => [...catalogKeys.all, "games"] as const,
  giftCards: () => [...catalogKeys.all, "gift-cards"] as const,
  game: (slug: string) => [...catalogKeys.all, "game", slug] as const,
  products: (gameId?: string) =>
    [...catalogKeys.all, "products", gameId ?? "all"] as const,
};

export function useGames() {
  return useQuery({
    queryKey: catalogKeys.games(),
    queryFn: fetchGames,
    staleTime: 5 * 60_000,
  });
}

export function useGiftCards() {
  return useQuery({
    queryKey: catalogKeys.giftCards(),
    queryFn: fetchGiftCards,
    staleTime: 5 * 60_000,
  });
}

export function useGame(slug: string) {
  return useQuery({
    queryKey: catalogKeys.game(slug),
    queryFn: () => fetchGame(slug),
    enabled: Boolean(slug),
    staleTime: 5 * 60_000,
  });
}

export function useProducts(gameId?: string) {
  return useQuery({
    queryKey: catalogKeys.products(gameId),
    queryFn: () => fetchProducts(gameId),
    staleTime: 5 * 60_000,
  });
}
