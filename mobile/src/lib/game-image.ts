import type { ImageSourcePropType } from "react-native";
import type { Game } from "@/types/catalog";

/**
 * Visuels catalogue (source unique) : web/public/images/games|operators.
 * mobile/assets/images/games|operators sont des symlinks vers cette source.
 * Firestore peut stocker un chemin (/images/games/freefire.webp) ou une URL.
 */
const GAME_IMAGES: Record<string, ImageSourcePropType> = {
  freefire: require("../../assets/images/games/freefire.webp"),
  mlbb: require("../../assets/images/games/mlbb.webp"),
  pubg: require("../../assets/images/games/pubg.webp"),
  bloodstrike: require("../../assets/images/games/bloodstrike.webp"),
  arenabreakout: require("../../assets/images/games/arenabreakout.webp"),
  farlight84: require("../../assets/images/games/farlight84.webp"),
  genshin: require("../../assets/images/games/genshin.webp"),
  hsr: require("../../assets/images/games/hsr.webp"),
  honorofkings: require("../../assets/images/games/honorofkings.webp"),
  magicchess: require("../../assets/images/games/magicchess.webp"),
  sausageman: require("../../assets/images/games/sausageman.webp"),
  wuwa: require("../../assets/images/games/wuwa.webp"),
  wutheringwave: require("../../assets/images/games/wutheringwave.webp"),
};

const GAME_BACKGROUNDS: Record<string, ImageSourcePropType> = {
  freefire: require("../../assets/images/games/freefire-bg.webp"),
  mlbb: require("../../assets/images/games/mlbb-bg.webp"),
  pubg: require("../../assets/images/games/pubg-bg.webp"),
  bloodstrike: require("../../assets/images/games/bloodstrike-bg.webp"),
  arenabreakout: require("../../assets/images/games/arenabreakout-bg.webp"),
  farlight84: require("../../assets/images/games/farlight84-bg.webp"),
  genshin: require("../../assets/images/games/genshin-bg.webp"),
  hsr: require("../../assets/images/games/hsr-bg.webp"),
  honorofkings: require("../../assets/images/games/honorofkings-bg.webp"),
  magicchess: require("../../assets/images/games/magicchess-bg.webp"),
  sausageman: require("../../assets/images/games/sausageman-bg.webp"),
  wuwa: require("../../assets/images/games/wuwa-bg.webp"),
  wutheringwave: require("../../assets/images/games/wutheringwave-bg.webp"),
};

const OPERATOR_IMAGES: Record<string, ImageSourcePropType> = {
  yas: require("../../assets/images/operators/mvola.webp"),
  airtel: require("../../assets/images/operators/airtel.webp"),
  orange: require("../../assets/images/operators/orange.webp"),
};

function keyFromPath(path: string | undefined): string | null {
  if (!path) return null;
  const match = path.match(/([a-z0-9]+)(?:-bg)?\.(?:png|webp|jpe?g|avif)$/i);
  return match ? match[1].toLowerCase() : null;
}

export function gameImage(game: Pick<Game, "id" | "image">): ImageSourcePropType | null {
  if (game.image && /^https?:\/\//.test(game.image)) {
    return { uri: game.image };
  }
  const key = keyFromPath(game.image) ?? game.id;
  return GAME_IMAGES[key] ?? null;
}

export function gameBackground(
  game: Pick<Game, "id" | "image">,
): ImageSourcePropType | null {
  const key = keyFromPath(game.image) ?? game.id;
  return GAME_BACKGROUNDS[key] ?? null;
}

export function operatorImage(id: string): ImageSourcePropType | null {
  return OPERATOR_IMAGES[id] ?? null;
}
