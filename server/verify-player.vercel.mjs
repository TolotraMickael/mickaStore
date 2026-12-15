function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function setCors(req, res) {
  const allowed = asString(process.env.PLAYER_VERIFY_ALLOWED_ORIGINS) || "*";
  const list = allowed.split(",").map((s) => s.trim()).filter(Boolean);
  const origin = asString(req.headers.origin);
  const allowAny = list.length === 0 || list.includes("*");
  const chosen = allowAny ? "*" : (list.includes(origin) ? origin : list[0] || "*");
  res.setHeader("Access-Control-Allow-Origin", chosen);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Vary", "Origin");
}

function normalizeResult(data) {
  if (!data || typeof data !== "object") {
    return { ok: false, message: "Réponse fournisseur invalide." };
  }
  const nickname = asString(data.nickname) || asString(data.name) || asString(data.playerName);
  const message = asString(data.message) || asString(data.error);
  const ok = data.ok === true || (data.ok !== false && Boolean(nickname));
  if (ok) {
    return {
      ok: true,
      nickname: nickname || undefined,
      message: message || (nickname ? `Compte trouvé : ${nickname}` : "Compte vérifié."),
    };
  }
  return { ok: false, message: message || "ID joueur introuvable." };
}

export default async function handler(req, res) {
  setCors(req, res);

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, message: "Méthode non autorisée." });
    return;
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const gameId = asString(body.gameId);
  const playerId = asString(body.playerId);
  const zoneId = asString(body.zoneId);
  const serverId = asString(body.serverId);

  if (!gameId || !playerId) {
    res.status(400).json({ ok: false, message: "gameId et playerId sont requis." });
    return;
  }
  if (!/^[0-9A-Za-z_-]{3,40}$/.test(gameId) || !/^[0-9A-Za-z_-]{4,32}$/.test(playerId)) {
    res.status(400).json({ ok: false, message: "Paramètres invalides." });
    return;
  }

  const providerUrl = asString(process.env.PLAYER_VERIFY_PROVIDER_URL);
  if (!providerUrl) {
    res.status(503).json({
      ok: false,
      message: "Vérification automatique non configurée sur le serveur.",
    });
    return;
  }

  const headers = { "Content-Type": "application/json" };
  const apiKey = asString(process.env.PLAYER_VERIFY_API_KEY);
  if (apiKey) {
    const headerName = asString(process.env.PLAYER_VERIFY_API_KEY_HEADER) || "Authorization";
    const prefix = process.env.PLAYER_VERIFY_API_KEY_PREFIX ?? "Bearer ";
    headers[headerName] = `${prefix}${apiKey}`;
  }

  const timeoutMs = Math.max(2000, Number(process.env.PLAYER_VERIFY_TIMEOUT_MS) || 8000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const upstream = await fetch(providerUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({
        gameId,
        playerId,
        zoneId: zoneId || undefined,
        serverId: serverId || undefined,
      }),
      signal: controller.signal,
    });
    const data = await upstream.json().catch(() => null);
    const normalized = normalizeResult(data);
    if (!upstream.ok && normalized.ok) {
      res.status(502).json({ ok: false, message: normalized.message || "Vérification impossible." });
      return;
    }
    res.status(normalized.ok ? 200 : 404).json(normalized);
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === "AbortError";
    res.status(isTimeout ? 504 : 502).json({
      ok: false,
      message: isTimeout
        ? "La vérification a expiré. Réessayez."
        : "Impossible de contacter le service de vérification.",
    });
  } finally {
    clearTimeout(timer);
  }
}
