import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const WEB_DIST = path.resolve(__dirname, "../web/dist");

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

function setCors(req, res) {
  const allowed = asString(process.env.PLAYER_VERIFY_ALLOWED_ORIGINS) || "*";
  const list = allowed.split(",").map((s) => s.trim()).filter(Boolean);
  const origin = asString(req.headers.origin);
  const allowAny = list.length === 0 || list.includes("*");
  const chosen = allowAny ? "*" : (list.includes(origin) ? origin : list[0] || "*");
  return {
    "Access-Control-Allow-Origin": chosen,
    "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    Vary: "Origin",
  };
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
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

async function handleVerifyPlayer(req, res, cors) {
  if (req.method === "OPTIONS") {
    res.writeHead(204, cors);
    res.end();
    return;
  }
  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, message: "Méthode non autorisée." }, cors);
    return;
  }

  const body = await readBody(req);
  if (body === null) {
    sendJson(res, 400, { ok: false, message: "JSON invalide." }, cors);
    return;
  }

  const gameId = asString(body.gameId);
  const playerId = asString(body.playerId);
  const zoneId = asString(body.zoneId);
  const serverId = asString(body.serverId);

  if (!gameId || !playerId) {
    sendJson(res, 400, { ok: false, message: "gameId et playerId sont requis." }, cors);
    return;
  }
  if (!/^[0-9A-Za-z_-]{3,40}$/.test(gameId) || !/^[0-9A-Za-z_-]{4,32}$/.test(playerId)) {
    sendJson(res, 400, { ok: false, message: "Paramètres invalides." }, cors);
    return;
  }

  const providerUrl = asString(process.env.PLAYER_VERIFY_PROVIDER_URL);
  if (!providerUrl) {
    sendJson(
      res,
      503,
      { ok: false, message: "Vérification automatique non configurée sur le server." },
      cors,
    );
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
      sendJson(res, 502, { ok: false, message: normalized.message || "Vérification impossible." }, cors);
      return;
    }
    sendJson(res, normalized.ok ? 200 : 404, normalized, cors);
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === "AbortError";
    sendJson(
      res,
      isTimeout ? 504 : 502,
      {
        ok: false,
        message: isTimeout
          ? "La vérification a expiré. Réessayez."
          : "Impossible de contacter le service de vérification.",
      },
      cors,
    );
  } finally {
    clearTimeout(timer);
  }
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};

async function serveStatic(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") return false;
  if (!existsSync(WEB_DIST)) return false;

  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "/") pathname = "/index.html";

  let filePath = path.resolve(WEB_DIST, `.${pathname}`);
  if (!filePath.startsWith(WEB_DIST)) {
    sendJson(res, 403, { ok: false, message: "Forbidden" });
    return true;
  }

  try {
    let stat = statSync(filePath);
    if (stat.isDirectory()) filePath = path.join(filePath, "index.html");
    stat = statSync(filePath);
    if (!stat.isFile()) throw new Error("not file");
  } catch {
    // SPA fallback
    filePath = path.join(WEB_DIST, "index.html");
    if (!existsSync(filePath)) return false;
  }

  const ext = path.extname(filePath).toLowerCase();
  const content = await readFile(filePath);
  res.writeHead(200, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Content-Length": content.length,
  });
  if (req.method === "HEAD") res.end();
  else res.end(content);
  return true;
}

const server = createServer(async (req, res) => {
  const cors = setCors(req, res);
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

  if (url.pathname === "/api/health") {
    sendJson(res, 200, { ok: true, service: "mickastore-server" }, cors);
    return;
  }

  if (url.pathname === "/api/verify-player") {
    await handleVerifyPlayer(req, res, cors);
    return;
  }

  if (await serveStatic(req, res)) return;

  sendJson(res, 404, { ok: false, message: "Not found" }, cors);
});

server.listen(PORT, () => {
  console.log(`MickaStore server prêt sur http://localhost:${PORT}`);
  console.log(`- API verify-player: POST http://localhost:${PORT}/api/verify-player`);
  console.log(`- Web statique: ${WEB_DIST} (si build présent)`);
});
