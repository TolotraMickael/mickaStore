export interface PlayerVerifyInput {
  gameId: string;
  playerId: string;
  zoneId?: string;
  serverId?: string;
}

export interface PlayerVerifyResult {
  ok: boolean;
  nickname?: string;
  message?: string;
}

const VERIFY_URL = import.meta.env.VITE_PLAYER_VERIFY_URL?.trim();

/**
 * Vérification réelle du compte joueur.
 *
 * Si `VITE_PLAYER_VERIFY_URL` est configuré, l'app appelle cet endpoint:
 *   POST { gameId, playerId, zoneId?, serverId? }
 * Réponse attendue: { ok: true, nickname: string } ou { ok:false, message }.
 *
 * Sans endpoint configuré, on ne simule pas de pseudo: on signale seulement
 * que la vérification automatique n'est pas disponible.
 */
export async function verifyPlayerAccount(
  input: PlayerVerifyInput,
): Promise<PlayerVerifyResult> {
  const playerId = input.playerId.trim();
  if (!playerId) return { ok: false, message: "Identifiant joueur manquant." };
  if (!/^[0-9A-Za-z_-]{4,32}$/.test(playerId)) {
    return { ok: false, message: "Identifiant joueur invalide." };
  }

  if (!VERIFY_URL) {
    return {
      ok: false,
      message:
        "Vérification automatique indisponible pour le moment. Vérifiez l'ID saisi avant de continuer.",
    };
  }

  try {
    const response = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gameId: input.gameId,
        playerId,
        zoneId: input.zoneId?.trim() || undefined,
        serverId: input.serverId?.trim() || undefined,
      }),
    });

    const data = (await response.json().catch(() => null)) as
      | { ok?: boolean; nickname?: string; name?: string; message?: string; error?: string }
      | null;

    if (!response.ok || !data?.ok) {
      return {
        ok: false,
        message:
          data?.message ||
          data?.error ||
          "Impossible de vérifier cet ID joueur. Vérifiez les informations saisies.",
      };
    }

    const nickname = (data.nickname || data.name || "").trim();
    return {
      ok: true,
      nickname: nickname || undefined,
      message: nickname ? `Compte trouvé : ${nickname}` : "Compte joueur vérifié.",
    };
  } catch {
    return {
      ok: false,
      message: "La vérification a échoué. Réessayez dans un instant.",
    };
  }
}

export function playerVerifyConfigured(): boolean {
  return Boolean(VERIFY_URL);
}
