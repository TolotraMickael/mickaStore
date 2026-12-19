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

export function useGames(options?: { includeInactive?: boolean }) {
  // Les cartes indisponibles doivent rester visibles sur l'accueil.
  const includeInactive = options?.includeInactive ?? true;
  return useQuery({
    queryKey: [...catalogKeys.games(), includeInactive ? "all" : "active"],
    queryFn: () => fetchGames({ includeInactive }),
    staleTime: 5 * 60_000,
  });
}

export function useGiftCards(options?: { includeInactive?: boolean }) {
  const includeInactive = options?.includeInactive ?? true;
  return useQuery({
    queryKey: [...catalogKeys.giftCards(), includeInactive ? "all" : "active"],
    queryFn: () => fetchGiftCards({ includeInactive }),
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

export function useProducts(gameId?: string, options?: { includeInactive?: boolean }) {
  const includeInactive = options?.includeInactive ?? false;
  return useQuery({
    queryKey: [...catalogKeys.products(gameId), includeInactive ? "all" : "active"],
    queryFn: () => fetchProducts(gameId, { includeInactive }),
    staleTime: 5 * 60_000,
  });
}
