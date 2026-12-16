type VercelReq = {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
};

type VercelRes = {
  status(code: number): VercelRes;
  setHeader(key: string, value: string): VercelRes;
  json(body: unknown): unknown;
  end(): unknown;
};

const TIMEOUT_MS = 5000;

function setCors(res: VercelRes) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}

function okPayload(nickname: string) {
  return { valid: true, nickname };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  setCors(res);

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  if (req.method !== "GET") {
    res.status(405).json({ valid: false, error: "Méthode non autorisée." });
    return;
  }

  const uidRaw = typeof req.query?.uid === "string" ? req.query.uid.trim() : "";
  if (!uidRaw) {
    res.status(400).json({ valid: false, error: "Paramètre uid requis." });
    return;
  }
  if (!/^[0-9A-Za-z_-]{6,32}$/.test(uidRaw)) {
    res.status(400).json({ valid: false, error: "ID joueur invalide." });
    return;
  }

  const volseverKey = process.env.VOLSEVER_API_KEY?.trim();
  if (!volseverKey) {
    res
      .status(503)
      .setHeader("Cache-Control", "no-store")
      .json({ valid: false, fallback: true, error: "Vérification indisponible, vérifiez votre ID manuellement." });
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const upstreamUrl = `https://gate.volsever.com/proxy/api/game/pubg-mobile-global?id=${encodeURIComponent(uidRaw)}`;
    const response = await fetch(upstreamUrl, {
      method: "GET",
      headers: { Accept: "application/json", "X-API-KEY": volseverKey },
      signal: controller.signal,
    });
    const data = (await response.json().catch(() => null)) as
      | { status?: boolean; message?: string; data?: { username?: string | null } }
      | null;

    if (response.ok && data?.status === true) {
      const nickname = typeof data?.data?.username === "string" ? data.data.username.trim() : "";
      if (!nickname) {
        res.status(404).json({ valid: false, error: "ID introuvable" });
        return;
      }
      res
        .status(200)
        .setHeader("Cache-Control", "public, s-maxage=7200, stale-while-revalidate=86400")
        .json(okPayload(nickname));
      return;
    }

    const msg = typeof data?.message === "string" ? data.message.trim() : "";
    const isNotFound =
      response.status === 404 || (data?.status === false && /not found|introuvable|invalid|tidak ditemukan/i.test(msg));
    if (isNotFound || (data?.status === false && msg)) {
      res.status(404).json({ valid: false, error: msg || "ID introuvable" });
      return;
    }
    res
      .status(503)
      .setHeader("Cache-Control", "no-store")
      .json({ valid: false, fallback: true, error: "Vérification indisponible, vérifiez votre ID manuellement." });
  } catch {
    res
      .status(503)
      .setHeader("Cache-Control", "no-store")
      .json({ valid: false, fallback: true, error: "Vérification indisponible, vérifiez votre ID manuellement." });
  } finally {
    clearTimeout(timer);
  }
}
