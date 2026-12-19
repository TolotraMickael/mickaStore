import type { Game, Product } from "@/types/catalog";

/** Un produit est achetable s'il est actif et pas en rupture de stock. */
export function isProductAvailable(product: Product): boolean {
  return product.active !== false && product.inStock !== false;
}

/**
 * Disponibilité pilotée par l'admin :
 * - `game.active === false` : jeu/carte affiché mais non cliquable.
 * - aucun produit achetable : jeu/carte indisponible (rupture de stock).
 *
 * Si la liste des produits n'est pas encore chargée, seul `game.active` est utilisé.
 */
export function isGameUnavailable(game: Game, products: Product[] = []): boolean {
  if (game.active === false) return true;
  if (products.length === 0) return false;
  return !products.some(
    (product) => product.gameId === game.id && isProductAvailable(product),
  );
}
