import type { Game } from "@/types/catalog";

const GRADIENTS: Record<string, readonly [string, string]> = {
  // freefire: ["#F77737", "#E1306C"],
  // mlbb: ["#0095F6", "#3B4CCA"],
  // pubg: ["#F5A623", "#B06C00"],
  // bloodstrike: ["#E1306C", "#8B0E3F"],
  // arenabreakout: ["#6B7280", "#1F2937"],
  // farlight84: ["#84CC16", "#047857"],
  // genshin: ["#38BDF8", "#6366F1"],
  // hsr: ["#A78BFA", "#6D28D9"],
  // honkai: ["#A78BFA", "#6D28D9"],
  // honorofkings: ["#F59E0B", "#D97706"],
  // magicchess: ["#D946EF", "#7E22CE"],
  // sausageman: ["#FB7185", "#BE123C"],
  // wuwa: ["#2DD4BF", "#0F766E"],
  // wutheringwave: ["#2DD4BF", "#0F766E"],
  // valorant: ["#FF4655", "#7F1D1D"],
  // codm: ["#22D3EE", "#0F172A"],
  // lol: ["#C8AA6E", "#1E3A8A"],
  // ragnarok: ["#FB923C", "#7C2D12"],
  playstation: ["#2563EB", "#0B1E4B"],
  steam: ["#1B2838", "#66C0F4"],
  xbox: ["#16A34A", "#052E16"],
  googleplay: ["#34A853", "#0B8043"],
  itunes: ["#D946EF", "#7E22CE"],
  netflix: ["#E50914", "#3B0A0A"],
};

const FALLBACK: readonly [string, string] = ["#E1306C", "#833AB4"];

export function gameGradient(game: Pick<Game, "id">): readonly [string, string] {
  return GRADIENTS[game.id] ?? FALLBACK;
}

export function gameInitials(name: string, fallback = ""): string {
  const letters = name
    .split(/\s+/)
    .map((word) => word[0])
    .filter(Boolean)
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return letters || fallback || "MS";
}
