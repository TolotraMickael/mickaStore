export interface PlayerVerifyResult {
  ok: boolean;
  nickname?: string;
  message?: string;
}

const VERIFY_URL = process.env.EXPO_PUBLIC_PLAYER_VERIFY_URL?.trim();

/** Vérification réelle du compte joueur (endpoint configurable). */
export async function verifyPlayerAccount(input: {
  gameId: string;
  playerId: string;
  zoneId?: string;
  serverId?: string;
}): Promise<PlayerVerifyResult> {
  const playerId = input.playerId.trim();
  if (!playerId) return { ok: false, message: "Identifiant joueur manquant." };
  if (!/^[0-9A-Za-z_-]{4,32}$/.test(playerId)) {
    return { ok: false, message: "Identifiant joueur invalide." };
  }
  if (!VERIFY_URL) {
    return {
      ok: false,
      message:
        "Vérification automatique indisponible pour le moment. Vérifiez l'ID avant de continuer.",
    };
  }
  try {
    const response = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, playerId }),
    });
    const data = (await response.json().catch(() => null)) as
      | { ok?: boolean; nickname?: string; name?: string; message?: string; error?: string }
      | null;
    if (!response.ok || !data?.ok) {
      return { ok: false, message: data?.message || data?.error || "ID joueur introuvable." };
    }
    const nickname = (data.nickname || data.name || "").trim();
    return { ok: true, nickname: nickname || undefined, message: nickname ? `Compte trouvé : ${nickname}` : "Compte vérifié." };
  } catch {
    return { ok: false, message: "La vérification a échoué. Réessayez." };
  }
}

export function playerVerifyConfigured(): boolean {
  return Boolean(VERIFY_URL);
}
