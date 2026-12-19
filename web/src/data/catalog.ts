import type { Game, Product } from "@/types/catalog";

/**
 * Catalogue de démonstration (mode sans backend).
 *
 * En production ces données vivent dans Firestore :
 *   games/{gameId}                  -> champs de Game (sans products)
 *   games/{gameId}/products/{id}    -> champs de Product
 *
 * Le même format est utilisé par le hook `useGames()` afin que l'UI soit
 * identique en mode démo et en mode Firebase.
 */

const playerId = () => ({
  key: "playerId",
  labelKey: `fields.playerId.label`,
  placeholderKey: `fields.playerId.placeholder`,
  required: true,
});

const zoneId = {
  key: "zoneId",
  labelKey: "fields.zoneId.label",
  placeholderKey: "fields.zoneId.placeholder",
  required: true,
};

const serverId = {
  key: "serverId",
  labelKey: "fields.serverId.label",
  placeholderKey: "fields.serverId.placeholder",
  required: true,
};

/** Jeux non activés tant que l'admin ne les rend pas disponibles. */
const DISABLED_BY_DEFAULT = new Set([
  "mlbb",
  "bloodstrike",
  "arenabreakout",
  "farlight84",
  "genshin",
  "hsr",
  "honorofkings",
  "magicchess",
  "sausageman",
  "wuwa",
]);

const BASE_GAMES: Game[] = [
  {
    id: "pubg",
    slug: "pubg-mobile",
    name: "PUBG Mobile",
    publisher: "Level Infinite",
    category: "topup",
    image: "/images/games/pubg.webp",
    accent: "from-amber-500 to-yellow-700",
    initials: "PU",
    popular: true,
    order: 3,
    fields: [playerId()],
    deliveryMinutes: 10,
  },
  {
    id: "freefire",
    slug: "free-fire",
    name: "Free Fire",
    publisher: "Garena",
    category: "topup",
    image: "/images/games/freefire.webp",
    accent: "from-orange-500 to-red-600",
    initials: "FF",
    popular: true,
    order: 1,
    fields: [playerId()],
    deliveryMinutes: 5,
  },
  {
    id: "mlbb",
    slug: "mobile-legends",
    name: "Mobile Legends",
    publisher: "Moonton",
    category: "topup",
    image: "/images/games/mlbb.webp",
    accent: "from-sky-500 to-blue-700",
    initials: "ML",
    popular: true,
    order: 2,
    fields: [playerId(), zoneId],
    deliveryMinutes: 10,
  },
  {
    id: "bloodstrike",
    slug: "blood-strike",
    name: "Blood Strike",
    publisher: "NetEase",
    category: "topup",
    image: "/images/games/bloodstrike.webp",
    accent: "from-rose-500 to-red-800",
    initials: "BS",
    popular: true,
    order: 4,
    fields: [playerId()],
    deliveryMinutes: 15,
  },
  {
    id: "arenabreakout",
    slug: "arena-breakout",
    name: "Arena Breakout",
    publisher: "Level Infinite",
    category: "topup",
    image: "/images/games/arenabreakout.webp",
    accent: "from-stone-500 to-neutral-800",
    initials: "AB",
    popular: false,
    order: 5,
    fields: [playerId()],
    deliveryMinutes: 15,
  },
  {
    id: "farlight84",
    slug: "farlight-84",
    name: "Farlight 84",
    publisher: "Lilith Games",
    category: "topup",
    image: "/images/games/farlight84.webp",
    accent: "from-lime-500 to-emerald-700",
    initials: "F8",
    popular: false,
    order: 6,
    fields: [playerId()],
    deliveryMinutes: 15,
  },
  {
    id: "genshin",
    slug: "genshin-impact",
    name: "Genshin Impact",
    publisher: "HoYoverse",
    category: "topup",
    image: "/images/games/genshin.webp",
    accent: "from-cyan-500 to-indigo-700",
    initials: "GI",
    popular: true,
    order: 7,
    fields: [playerId(), serverId],
    deliveryMinutes: 10,
  },
  {
    id: "hsr",
    slug: "honkai-star-rail",
    name: "Honkai: Star Rail",
    publisher: "HoYoverse",
    category: "topup",
    image: "/images/games/hsr.webp",
    accent: "from-violet-500 to-purple-800",
    initials: "HS",
    popular: false,
    order: 8,
    fields: [playerId(), serverId],
    deliveryMinutes: 10,
  },
  {
    id: "honorofkings",
    slug: "honor-of-kings",
    name: "Honor of Kings",
    publisher: "Level Infinite",
    category: "topup",
    image: "/images/games/honorofkings.webp",
    accent: "from-yellow-500 to-orange-700",
    initials: "HK",
    popular: false,
    order: 9,
    fields: [playerId()],
    deliveryMinutes: 20,
  },
  {
    id: "magicchess",
    slug: "magic-chess",
    name: "Magic Chess",
    publisher: "Moonton",
    category: "topup",
    image: "/images/games/magicchess.webp",
    accent: "from-fuchsia-500 to-pink-700",
    initials: "MC",
    popular: false,
    order: 10,
    fields: [playerId(), zoneId],
    deliveryMinutes: 15,
  },
  {
    id: "sausageman",
    slug: "sausage-man",
    name: "Sausage Man",
    publisher: "X.D. Network",
    category: "topup",
    image: "/images/games/sausageman.webp",
    accent: "from-red-400 to-rose-700",
    initials: "SM",
    popular: false,
    order: 11,
    fields: [playerId()],
    deliveryMinutes: 20,
  },
  {
    id: "wuwa",
    slug: "wuthering-waves",
    name: "Wuthering Waves",
    publisher: "Kuro Games",
    category: "topup",
    image: "/images/games/wutheringwave.webp",
    accent: "from-teal-500 to-cyan-800",
    initials: "WW",
    popular: false,
    order: 12,
    fields: [playerId(), serverId],
    deliveryMinutes: 15,
  },
];

export const GAMES: Game[] = BASE_GAMES.map((game) =>
  DISABLED_BY_DEFAULT.has(game.id) ? { ...game, active: false } : game,
);

interface Tier {
  name: string;
  price: number;
  oldPrice?: number;
  badge?: string;
  popular?: boolean;
}

function buildProducts(
  gameId: string,
  unit: string,
  tiers: Tier[],
): Product[] {
  return tiers.map((tier) => ({
    id: `${gameId}-${tier.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    gameId,
    name: `${tier.name} ${unit}`,
    amount: Number.parseInt(tier.name, 10) || 0,
    priceAr: tier.price,
    ...(tier.oldPrice !== undefined ? { oldPriceAr: tier.oldPrice } : {}),
    ...(tier.badge !== undefined ? { badge: tier.badge } : {}),
    ...(tier.popular !== undefined ? { popular: tier.popular } : {}),
  }));
}

export const PRODUCTS: Product[] = [
  ...buildProducts("pubg", "UC", [
    { name: "60", price: 4_900 },
    { name: "325", price: 24_000, popular: true },
    { name: "660", price: 47_500 },
    { name: "1800", price: 127_000 },
    { name: "3850", price: 258_000 },
  ]),
  ...buildProducts("freefire", "diamants", [
    { name: "25", price: 2_900 },
    { name: "50", price: 5_500 },
    { name: "110", price: 11_000, oldPrice: 12_500, popular: true, badge: "-12%" },
    { name: "220", price: 21_500 },
    { name: "560", price: 53_000, badge: "Populaire" },
    { name: "1180", price: 108_000 },
  ]),
  ...buildProducts("mlbb", "diamants", [
    { name: "5", price: 2_500 },
    { name: "11", price: 4_900 },
    { name: "22", price: 9_500, popular: true },
    { name: "56", price: 23_500 },
    { name: "86", price: 35_500 },
    { name: "172", price: 69_000 },
  ]),
  ...buildProducts("bloodstrike", "or", [
    { name: "100", price: 5_500 },
    { name: "300", price: 15_500, popular: true },
    { name: "500", price: 25_000 },
    { name: "1000", price: 48_000 },
  ]),
  ...buildProducts("arenabreakout", "points", [
    { name: "60", price: 5_000 },
    { name: "310", price: 24_500, popular: true },
    { name: "630", price: 48_000 },
    { name: "1580", price: 118_000 },
  ]),
  ...buildProducts("farlight84", "or", [
    { name: "110", price: 5_200 },
    { name: "330", price: 15_000, popular: true },
    { name: "560", price: 24_500 },
  ]),
  ...buildProducts("genshin", "cristaux", [
    { name: "60", price: 5_500 },
    { name: "300", price: 26_000 },
    { name: "980", price: 82_000, popular: true },
    { name: "1980", price: 162_000 },
    { name: "3280", price: 262_000 },
  ]),
  ...buildProducts("hsr", "cristaux", [
    { name: "60", price: 5_500 },
    { name: "300", price: 26_000 },
    { name: "980", price: 82_000, popular: true },
    { name: "1980", price: 162_000 },
  ]),
  ...buildProducts("honorofkings", "tokens", [
    { name: "80", price: 5_200 },
    { name: "240", price: 15_000, popular: true },
    { name: "800", price: 48_000 },
  ]),
  ...buildProducts("magicchess", "diamants", [
    { name: "50", price: 5_000 },
    { name: "150", price: 14_500, popular: true },
    { name: "300", price: 28_000 },
  ]),
  ...buildProducts("sausageman", "bonbons", [
    { name: "60", price: 5_500 },
    { name: "300", price: 26_000, popular: true },
    { name: "980", price: 80_000 },
  ]),
  ...buildProducts("wuwa", "astrites", [
    { name: "60", price: 5_500 },
    { name: "300", price: 26_000, popular: true },
    { name: "980", price: 82_000 },
  ]),
];

export const GIFTCARDS: Game[] = [
  {
    id: "googleplay",
    slug: "google-play",
    name: "Google Play",
    publisher: "Carte cadeau",
    category: "giftcard",
    accent: "from-emerald-500 to-teal-700",
    initials: "GP",
    popular: true,
    order: 1,
    fields: [],
    deliveryMinutes: 5,
  },
  {
    id: "appstore",
    slug: "app-store",
    name: "App Store & iTunes",
    publisher: "Carte cadeau",
    category: "giftcard",
    accent: "from-sky-500 to-blue-700",
    initials: "AS",
    popular: true,
    order: 2,
    fields: [],
    deliveryMinutes: 5,
  },
  {
    id: "steam",
    slug: "steam",
    name: "Steam",
    publisher: "Carte cadeau",
    category: "giftcard",
    accent: "from-slate-600 to-neutral-900",
    initials: "ST",
    popular: true,
    order: 3,
    fields: [],
    deliveryMinutes: 5,
  },
  {
    id: "playstation",
    slug: "playstation",
    name: "PlayStation",
    publisher: "Carte cadeau",
    category: "giftcard",
    accent: "from-blue-600 to-indigo-900",
    initials: "PS",
    popular: false,
    order: 4,
    fields: [],
    deliveryMinutes: 10,
  },
  {
    id: "xbox",
    slug: "xbox",
    name: "Xbox",
    publisher: "Carte cadeau",
    category: "giftcard",
    accent: "from-green-500 to-emerald-800",
    initials: "XB",
    popular: false,
    order: 5,
    fields: [],
    deliveryMinutes: 10,
  },
  {
    id: "razergold",
    slug: "razer-gold",
    name: "Razer Gold",
    publisher: "Carte cadeau",
    category: "giftcard",
    accent: "from-lime-500 to-green-800",
    initials: "RG",
    popular: false,
    order: 6,
    fields: [],
    deliveryMinutes: 10,
  },
  {
    id: "nintendo",
    slug: "nintendo-eshop",
    name: "Nintendo eShop",
    publisher: "Carte cadeau",
    category: "giftcard",
    accent: "from-red-500 to-rose-800",
    initials: "NT",
    popular: false,
    order: 7,
    fields: [],
    deliveryMinutes: 15,
  },
];

export const GIFT_CARD_PRODUCTS: Product[] = [
  ...buildProducts("googleplay", "USD", [
    { name: "5", price: 24_500 },
    { name: "10", price: 48_500, popular: true },
    { name: "25", price: 120_000 },
    { name: "50", price: 238_000 },
  ]),
  ...buildProducts("appstore", "USD", [
    { name: "5", price: 25_500 },
    { name: "10", price: 50_500, popular: true },
    { name: "25", price: 125_000 },
  ]),
  ...buildProducts("steam", "USD", [
    { name: "5", price: 25_000 },
    { name: "10", price: 49_500 },
    { name: "20", price: 98_000, popular: true },
  ]),
  ...buildProducts("playstation", "USD", [
    { name: "10", price: 52_000 },
    { name: "25", price: 128_000, popular: true },
    { name: "50", price: 252_000 },
  ]),
  ...buildProducts("xbox", "USD", [
    { name: "10", price: 51_500 },
    { name: "25", price: 127_000, popular: true },
  ]),
  ...buildProducts("razergold", "USD", [
    { name: "5", price: 25_000 },
    { name: "10", price: 49_500, popular: true },
    { name: "20", price: 97_500 },
  ]),
  ...buildProducts("nintendo", "USD", [
    { name: "10", price: 52_500 },
    { name: "20", price: 103_000, popular: true },
    { name: "35", price: 179_000 },
  ]),
];

export const ALL_GAMES: Game[] = [...GAMES, ...GIFTCARDS];

export const ALL_PRODUCTS: Product[] = [...PRODUCTS, ...GIFT_CARD_PRODUCTS];

export function findGame(slugOrId: string): Game | undefined {
  return ALL_GAMES.find(
    (game) => game.slug === slugOrId || game.id === slugOrId,
  );
}

export function productsForGame(gameId: string): Product[] {
  return ALL_PRODUCTS.filter((product) => product.gameId === gameId);
}
