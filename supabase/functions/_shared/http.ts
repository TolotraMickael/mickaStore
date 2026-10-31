import { corsHeaders } from "./cors.ts";

export class HttpError extends Error {
  status: number;
  code: string;

  constructor(status: number, message: string, code = "payment_error") {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
  }
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export function errorResponse(error: unknown): Response {
  if (error instanceof HttpError) {
    return json({ error: error.message, code: error.code }, error.status);
  }

  console.error("Payment function error", error);
  return json(
    { error: "Erreur interne du service de paiement", code: "internal_error" },
    500,
  );
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new Error("objet attendu");
    }
    return body as Record<string, unknown>;
  } catch {
    throw new HttpError(400, "Corps JSON invalide", "invalid_json");
  }
}
