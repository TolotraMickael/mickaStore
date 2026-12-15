import type { ImageSourcePropType } from "react-native";
import type { Game } from "@/types/catalog";

/**
 * Les visuels des jeux sont embarqués dans l'application pour rester
 * identiques au site web (mêmes fichiers que `web/public/images/games`).
 * Firestore ne stocke que le chemin (`/images/games/freefire.png`) : on le
 * convertit en ressource locale, et on retombe sur l'identifiant du jeu.
 */
const GAME_IMAGES: Record<string, ImageSourcePropType> = {
  freefire: require("../../assets/images/games/freefire.png"),
  mlbb: require("../../assets/images/games/mlbb.png"),
  pubg: require("../../assets/images/games/pubg.png"),
  bloodstrike: require("../../assets/images/games/bloodstrike.png"),
  arenabreakout: require("../../assets/images/games/arenabreakout.png"),
  farlight84: require("../../assets/images/games/farlight84.png"),
  genshin: require("../../assets/images/games/genshin.png"),
  hsr: require("../../assets/images/games/hsr.png"),
  honorofkings: require("../../assets/images/games/honorofkings.png"),
  magicchess: require("../../assets/images/games/magicchess.png"),
  sausageman: require("../../assets/images/games/sausageman.png"),
  wuwa: require("../../assets/images/games/wuwa.png"),
  wutheringwave: require("../../assets/images/games/wutheringwave.png"),
};

const GAME_BACKGROUNDS: Record<string, ImageSourcePropType> = {
  freefire: require("../../assets/images/games/freefire-bg.png"),
  mlbb: require("../../assets/images/games/mlbb-bg.png"),
  pubg: require("../../assets/images/games/pubg-bg.png"),
  bloodstrike: require("../../assets/images/games/bloodstrike-bg.png"),
  arenabreakout: require("../../assets/images/games/arenabreakout-bg.png"),
  farlight84: require("../../assets/images/games/farlight84-bg.png"),
  genshin: require("../../assets/images/games/genshin-bg.png"),
  hsr: require("../../assets/images/games/hsr-bg.png"),
  honorofkings: require("../../assets/images/games/honorofkings-bg.png"),
  magicchess: require("../../assets/images/games/magicchess-bg.png"),
  sausageman: require("../../assets/images/games/sausageman-bg.png"),
  wuwa: require("../../assets/images/games/wuwa-bg.png"),
  wutheringwave: require("../../assets/images/games/wutheringwave-bg.png"),
};

const OPERATOR_IMAGES: Record<string, ImageSourcePropType> = {
  yas: require("../../assets/images/operators/mvola.png"),
  airtel: require("../../assets/images/operators/airtel.png"),
  orange: require("../../assets/images/operators/orange.png"),
};

function keyFromPath(path: string | undefined): string | null {
  if (!path) return null;
  const match = path.match(/([a-z0-9]+)(?:-bg)?\.png$/i);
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
