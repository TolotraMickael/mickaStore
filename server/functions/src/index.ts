import { onRequest } from "firebase-functions/v2/https";
import { defineString } from "firebase-functions/params";

const providerUrlParam = defineString("PLAYER_VERIFY_PROVIDER_URL", { default: "" });
const apiKeyParam = defineString("PLAYER_VERIFY_API_KEY", { default: "" });
const apiKeyHeaderParam = defineString("PLAYER_VERIFY_API_KEY_HEADER", { default: "Authorization" });
const apiKeyPrefixParam = defineString("PLAYER_VERIFY_API_KEY_PREFIX", { default: "Bearer " });
const timeoutParam = defineString("PLAYER_VERIFY_TIMEOUT_MS", { default: "8000" });
const allowedOriginsParam = defineString("PLAYER_VERIFY_ALLOWED_ORIGINS", { default: "*" });

interface VerifyPayload {
  gameId?: unknown;
  playerId?: unknown;
  zoneId?: unknown;
  serverId?: unknown;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function setCors(req: { headers: Record<string, unknown> }, res: {
  set: (key: string, value: string) => void;
}) {
  const allowed = allowedOriginsParam.value().split(",").map((s) => s.trim()).filter(Boolean);
  const origin = String(req.headers.origin || "");
  const allowAny = allowed.length === 0 || allowed.includes("*");
  const chosen = allowAny ? "*" : (allowed.includes(origin) ? origin : allowed[0] || "*");
  res.set("Access-Control-Allow-Origin", chosen);
  res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.set("Vary", "Origin");
}

function normalizeResult(data: unknown): { ok: boolean; nickname?: string; message?: string } {
  if (!data || typeof data !== "object") {
    return { ok: false, message: "Réponse fournisseur invalide." };
  }
  const record = data as Record<string, unknown>;
  const explicitOk = record.ok;
  const nickname = asString(record.nickname) || asString(record.name) || asString(record.playerName);
  const message = asString(record.message) || asString(record.error);
  const ok = explicitOk === true || (explicitOk !== false && Boolean(nickname));
  if (ok) {
    return { ok: true, nickname: nickname || undefined, message: message || (nickname ? `Compte trouvé : ${nickname}` : "Compte vérifié.") };
  }
  return { ok: false, message: message || "ID joueur introuvable." };
}

export const verifyPlayerId = onRequest(
  { region: "europe-west1", cors: false, timeoutSeconds: 15, invoker: "public" },
  async (req, res) => {
    setCors(req, res);
    if (req.method === "OPTIONS") {
      res.status(204).send("");
      return;
    }
    if (req.method !== "POST") {
      res.status(405).json({ ok: false, message: "Méthode non autorisée." });
      return;
    }

    const payload = (req.body || {}) as VerifyPayload;
    const gameId = asString(payload.gameId);
    const playerId = asString(payload.playerId);
    const zoneId = asString(payload.zoneId);
    const serverId = asString(payload.serverId);

    if (!gameId || !playerId) {
      res.status(400).json({ ok: false, message: "gameId et playerId sont requis." });
      return;
    }
    if (!/^[0-9A-Za-z_-]{3,40}$/.test(gameId) || !/^[0-9A-Za-z_-]{4,32}$/.test(playerId)) {
      res.status(400).json({ ok: false, message: "Paramètres invalides." });
      return;
    }

    const providerUrl = providerUrlParam.value().trim();
    if (!providerUrl) {
      res.status(503).json({
        ok: false,
        message: "Vérification automatique non configurée sur le serveur.",
      });
      return;
    }

    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const apiKey = apiKeyParam.value().trim();
    if (apiKey) {
      const headerName = apiKeyHeaderParam.value().trim() || "Authorization";
      const prefix = apiKeyPrefixParam.value();
      headers[headerName] = `${prefix}${apiKey}`;
    }

    const timeoutMs = Math.max(2000, Number(timeoutParam.value()) || 8000);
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
        // Ne pas faire confiance à un OK ambigu sur erreur HTTP.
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
  },
);
