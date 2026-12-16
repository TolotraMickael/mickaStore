export const UNAVAILABLE_GAME_IDS = new Set([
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

export function isGameUnavailable(gameId: string) {
  return UNAVAILABLE_GAME_IDS.has(gameId);
}
